INSERT INTO public.profiles (handle, display_name, avatar_url, banner_url, bio, otaku_tags)
VALUES ('bottsugweb', 'Bot TsuGWeb', '/tsug-logo.png', '/tsug-cover.jpg', 'Bot oficial: tutoriales, avisos y próximas novedades de TsuGWeb. No gestiona TsuG verify.', ARRAY['Tutoriales','Novedades'])
ON CONFLICT (handle) DO NOTHING;

CREATE OR REPLACE FUNCTION public.bot_brennan_room() RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE bot uuid; br uuid; pair text; rid uuid;
BEGIN
  SELECT id INTO bot FROM public.profiles WHERE handle='bottsugweb';
  SELECT id INTO br FROM public.profiles WHERE handle='brennanxz';
  IF bot IS NULL OR br IS NULL THEN RETURN NULL; END IF;
  pair := least(bot::text,br::text)||':'||greatest(bot::text,br::text);
  INSERT INTO public.chat_rooms(kind,creator_id,private_pair) VALUES('private',bot,pair)
    ON CONFLICT(private_pair) DO UPDATE SET private_pair=EXCLUDED.private_pair RETURNING id INTO rid;
  INSERT INTO public.chat_members(room_id,profile_id) VALUES(rid,bot),(rid,br) ON CONFLICT DO NOTHING;
  RETURN rid;
END $$;
REVOKE ALL ON FUNCTION public.bot_brennan_room() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.bot_brennan_room() TO service_role;

DO $$ DECLARE rid uuid := public.bot_brennan_room(); bot uuid;
BEGIN
  IF rid IS NOT NULL THEN
    SELECT id INTO bot FROM public.profiles WHERE handle='bottsugweb';
    INSERT INTO public.chat_messages(room_id,sender_id,body) VALUES
    (rid,bot,E'📝 BORRADOR (Tutorial): Cómo usar Mensajes\n\nAbre Mensajes → Chats Privados para hablar 1 a 1, o Grupos Otaku para crear o unirte a grupos por tema. Solo texto, emojis e imágenes.\n\nRevísalo y publícalo desde la sección Bot TsuGWeb cuando esté listo.'),
    (rid,bot,E'📝 BORRADOR (Tutorial): IA Recomendadora\n\nEntra en IA Recomendadora y elige Anime, Manga, Cosplay o VTuber. Usa los botones rápidos o escribe lo que buscas.\n\nRevísalo y publícalo desde la sección Bot TsuGWeb cuando esté listo.'),
    (rid,bot,E'📝 BORRADOR (Próximamente): Nuevas mejoras en estudio\n\nEstamos preparando más funciones para la comunidad otaku. Sin fecha confirmada.\n\nRevísalo y publícalo desde la sección Bot TsuGWeb cuando esté listo.');
  END IF;
END $$;