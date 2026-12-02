CREATE OR REPLACE FUNCTION public.is_brennan() RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$ SELECT EXISTS (SELECT 1 FROM auth.users u JOIN public.admin_claims c ON lower(c.email) = lower(u.email) JOIN public.user_roles r ON r.user_id = u.id AND r.role = 'admin' WHERE u.id = (SELECT auth.uid()) AND c.handle = 'brennanxz') $$;
REVOKE ALL ON FUNCTION public.is_brennan() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_brennan() TO authenticated, service_role;

CREATE TABLE public.chat_rooms (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), kind text NOT NULL CHECK (kind IN ('private','group')), name text NOT NULL DEFAULT '', topic text NOT NULL DEFAULT '', creator_id uuid NOT NULL REFERENCES public.profiles(id), private_pair text UNIQUE, created_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT ON public.chat_rooms TO authenticated; GRANT ALL ON public.chat_rooms TO service_role;
ALTER TABLE public.chat_rooms ENABLE ROW LEVEL SECURITY;
CREATE INDEX chat_rooms_creator_idx ON public.chat_rooms(creator_id);
CREATE TABLE public.chat_members (room_id uuid NOT NULL REFERENCES public.chat_rooms(id) ON DELETE CASCADE, profile_id uuid NOT NULL REFERENCES public.profiles(id), joined_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(room_id,profile_id));
GRANT SELECT ON public.chat_members TO authenticated; GRANT ALL ON public.chat_members TO service_role;
ALTER TABLE public.chat_members ENABLE ROW LEVEL SECURITY;
CREATE INDEX chat_members_profile_idx ON public.chat_members(profile_id,room_id);
CREATE OR REPLACE FUNCTION public.is_chat_member(room uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$ SELECT EXISTS (SELECT 1 FROM public.chat_members WHERE room_id=room AND profile_id=(SELECT public.my_profile_id())) $$;
REVOKE ALL ON FUNCTION public.is_chat_member(uuid) FROM PUBLIC, anon; GRANT EXECUTE ON FUNCTION public.is_chat_member(uuid) TO authenticated, service_role;
CREATE POLICY "Discover groups or own chats" ON public.chat_rooms FOR SELECT TO authenticated USING (kind='group' OR public.is_chat_member(id));
CREATE POLICY "Room members read membership" ON public.chat_members FOR SELECT TO authenticated USING (public.is_chat_member(room_id));

CREATE TABLE public.chat_messages (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), room_id uuid NOT NULL REFERENCES public.chat_rooms(id) ON DELETE CASCADE, sender_id uuid NOT NULL REFERENCES public.profiles(id), body text NOT NULL DEFAULT '', image_path text, created_at timestamptz NOT NULL DEFAULT now(), CHECK(char_length(body)<=2000), CHECK(length(trim(body))>0 OR image_path IS NOT NULL));
GRANT SELECT, INSERT ON public.chat_messages TO authenticated; GRANT ALL ON public.chat_messages TO service_role;
ALTER TABLE public.chat_messages ENABLE ROW LEVEL SECURITY;
CREATE INDEX chat_messages_room_created_idx ON public.chat_messages(room_id,created_at DESC);
CREATE INDEX chat_messages_sender_idx ON public.chat_messages(sender_id);
CREATE POLICY "Members read messages" ON public.chat_messages FOR SELECT TO authenticated USING (public.is_chat_member(room_id));
CREATE POLICY "Members send text or images as self" ON public.chat_messages FOR INSERT TO authenticated WITH CHECK (sender_id=(SELECT public.my_profile_id()) AND public.is_chat_member(room_id) AND (image_path IS NULL OR (split_part(image_path,'/',1)=room_id::text AND split_part(image_path,'/',2)=(SELECT auth.uid())::text AND image_path ~ '\.(png|jpg|jpeg|webp|gif)$')));

CREATE OR REPLACE FUNCTION public.open_private_chat(peer uuid) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$ DECLARE me uuid := public.my_profile_id(); rid uuid; pair text; BEGIN IF me IS NULL OR me=peer OR NOT EXISTS(SELECT 1 FROM public.profiles WHERE id=peer AND user_id IS NOT NULL) THEN RAISE EXCEPTION 'Perfil no válido'; END IF; pair := least(me::text,peer::text)||':'||greatest(me::text,peer::text); INSERT INTO public.chat_rooms(kind,creator_id,private_pair) VALUES('private',me,pair) ON CONFLICT(private_pair) DO UPDATE SET private_pair=EXCLUDED.private_pair RETURNING id INTO rid; INSERT INTO public.chat_members(room_id,profile_id) VALUES(rid,me),(rid,peer) ON CONFLICT DO NOTHING; RETURN rid; END $$;
CREATE OR REPLACE FUNCTION public.create_otaku_group(group_name text, group_topic text) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$ DECLARE me uuid := public.my_profile_id(); rid uuid; BEGIN IF me IS NULL OR length(trim(group_name)) NOT BETWEEN 3 AND 60 OR group_topic NOT IN ('Anime','Manga','Cosplay','VTubers','FanArts','Figuras','Gaming') THEN RAISE EXCEPTION 'Grupo no válido'; END IF; INSERT INTO public.chat_rooms(kind,name,topic,creator_id) VALUES('group',trim(group_name),group_topic,me) RETURNING id INTO rid; INSERT INTO public.chat_members(room_id,profile_id) VALUES(rid,me); RETURN rid; END $$;
CREATE OR REPLACE FUNCTION public.join_otaku_group(room uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$ DECLARE me uuid := public.my_profile_id(); BEGIN IF me IS NULL OR NOT EXISTS(SELECT 1 FROM public.chat_rooms WHERE id=room AND kind='group') THEN RAISE EXCEPTION 'Grupo no válido'; END IF; INSERT INTO public.chat_members(room_id,profile_id) VALUES(room,me) ON CONFLICT DO NOTHING; END $$;
CREATE OR REPLACE FUNCTION public.leave_otaku_group(room uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$ BEGIN IF NOT EXISTS(SELECT 1 FROM public.chat_rooms WHERE id=room AND kind='group') THEN RAISE EXCEPTION 'Grupo no válido'; END IF; DELETE FROM public.chat_members WHERE room_id=room AND profile_id=(SELECT public.my_profile_id()); END $$;
REVOKE ALL ON FUNCTION public.open_private_chat(uuid), public.create_otaku_group(text,text), public.join_otaku_group(uuid), public.leave_otaku_group(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.open_private_chat(uuid), public.create_otaku_group(text,text), public.join_otaku_group(uuid), public.leave_otaku_group(uuid) TO authenticated;

CREATE POLICY "Members upload private chat images" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id='chat-images' AND (storage.foldername(name))[2]=(SELECT auth.uid())::text AND public.is_chat_member(((storage.foldername(name))[1])::uuid));
CREATE POLICY "Members read private chat images" ON storage.objects FOR SELECT TO authenticated USING (bucket_id='chat-images' AND public.is_chat_member(((storage.foldername(name))[1])::uuid));

CREATE TABLE public.app_feedback (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), profile_id uuid NOT NULL REFERENCES public.profiles(id), kind text NOT NULL CHECK(kind IN ('suggestion','bug','comment')), subject text NOT NULL CHECK(char_length(subject) BETWEEN 3 AND 100), body text NOT NULL CHECK(char_length(body) BETWEEN 10 AND 3000), status text NOT NULL DEFAULT 'new' CHECK(status IN ('new','reviewing','resolved')), admin_note text NOT NULL DEFAULT '', created_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT,INSERT ON public.app_feedback TO authenticated; GRANT ALL ON public.app_feedback TO service_role;
ALTER TABLE public.app_feedback ENABLE ROW LEVEL SECURITY;
CREATE INDEX app_feedback_owner_created_idx ON public.app_feedback(profile_id,created_at DESC);
CREATE POLICY "Authors or Brennan read feedback" ON public.app_feedback FOR SELECT TO authenticated USING (profile_id=(SELECT public.my_profile_id()) OR (SELECT public.is_brennan()));
CREATE POLICY "Authors submit new feedback" ON public.app_feedback FOR INSERT TO authenticated WITH CHECK (profile_id=(SELECT public.my_profile_id()) AND status='new' AND admin_note='');

CREATE TABLE public.bot_updates (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), title text NOT NULL CHECK(char_length(title) BETWEEN 3 AND 120), body text NOT NULL CHECK(char_length(body) BETWEEN 3 AND 3000), kind text NOT NULL CHECK(kind IN ('tutorial','update','notice')), media_url text, media_type text CHECK(media_type IN ('image','video')), created_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT ON public.bot_updates TO anon,authenticated; GRANT ALL ON public.bot_updates TO service_role;
ALTER TABLE public.bot_updates ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public bot notices" ON public.bot_updates FOR SELECT TO anon,authenticated USING(true);
INSERT INTO public.bot_updates(title,body,kind,media_url,media_type) VALUES
('Tu primera publicación otaku','1. Inicia sesión y acepta los términos.\n2. Pulsa Publicar y escribe sobre anime, manga o cultura otaku.\n3. Elige una categoría y añade una imagen si quieres.\n4. Pulsa Publicar. El contenido pasa por la revisión otaku.','tutorial','/tutorial-publish.mp4','video'),
('Tu perfil, tu universo','Abre tu perfil y pulsa Editar perfil. Puedes cambiar tu nombre, avatar, portada, biografía y etiquetas otaku. Solo puedes editar tu propio perfil.','tutorial','/tutorial-profile.png','image'),
('En estudio: más espacios para la comunidad','Estamos explorando mejoras para descubrir comunidades y compartir intereses otaku. Son ideas en estudio, sin fecha de lanzamiento confirmada.','update','/tsug-cover.jpg','image'),
('Un espacio seguro para la cultura otaku','Respeta a los demás, evita el spam y no compartas información privada. El bot ofrece orientación y avisos; las decisiones de moderación corresponden al equipo.','notice',NULL,NULL);

DROP POLICY "Own or admin read requests" ON public.verify_requests;
DROP POLICY "Admins update requests" ON public.verify_requests;
CREATE POLICY "Applicants or Brennan read requests" ON public.verify_requests FOR SELECT TO authenticated USING (profile_id=(SELECT public.my_profile_id()) OR (SELECT public.is_brennan()));
CREATE POLICY "Brennan updates requests" ON public.verify_requests FOR UPDATE TO authenticated USING ((SELECT public.is_brennan())) WITH CHECK ((SELECT public.is_brennan()));

ALTER PUBLICATION supabase_realtime ADD TABLE public.chat_messages;
