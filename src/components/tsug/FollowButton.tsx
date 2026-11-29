import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { useActions } from "@/hooks/use-actions";
import { cn } from "@/lib/utils";

export function FollowButton({ profileId, className }: { profileId: string; className?: string }) {
  const { profile, following } = useAuth();
  const { toggleFollow } = useActions();
  if (profile?.id === profileId) return null;
  const is = following.includes(profileId);
  return (
    <Button
      size="sm"
      variant={is ? "outline" : "default"}
      className={cn("rounded-full font-semibold", !is && "bg-neon text-primary-foreground hover:opacity-90", className)}
      onClick={(e) => {
        e.preventDefault();
        toggleFollow(profileId);
      }}
    >
      {is ? "Siguiendo" : "Seguir"}
    </Button>
  );
}
