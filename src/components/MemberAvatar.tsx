import { useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Camera, Loader2, UserRound } from "lucide-react";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";

const BUCKET = "profile-pics";

/** Seeded pics are plain URLs; member uploads are stored paths that need signing. */
function isDirectUrl(value: string) {
  return value.startsWith("/") || value.startsWith("http");
}

export function useAvatarUrl(avatar: string | null | undefined) {
  return useQuery({
    queryKey: ["avatar-url", avatar],
    enabled: Boolean(avatar),
    staleTime: 30 * 60 * 1000,
    queryFn: async (): Promise<string | null> => {
      if (!avatar) return null;
      if (isDirectUrl(avatar)) return avatar;
      const { data } = await supabase.storage.from(BUCKET).createSignedUrl(avatar, 60 * 60);
      return data?.signedUrl ?? null;
    },
  });
}

/**
 * Profile photo with a change button for the member themselves or a club admin.
 * The storage policies enforce the same rule server-side.
 */
export function MemberAvatar({
  profileId,
  displayName,
  avatarUrl,
}: {
  profileId: string | null;
  displayName: string;
  avatarUrl: string | null;
}) {
  const { userId, isAdmin } = useAuth();
  const queryClient = useQueryClient();
  const fileInput = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const resolved = useAvatarUrl(avatarUrl);

  const canChange = Boolean(profileId) && (isAdmin || (userId != null && userId === profileId));

  async function upload(file: File | undefined) {
    if (!file || !profileId || !userId) return;
    setBusy(true);
    try {
      const ext = file.name.split(".").pop()?.toLowerCase() ?? "jpg";
      // Folder must be the uploader's own id — storage policies check exactly that.
      const path = `${userId}/${profileId}-${Date.now()}.${ext}`;
      const upload = await supabase.storage
        .from(BUCKET)
        .upload(path, file, file.type ? { contentType: file.type } : undefined);
      if (upload.error) throw upload.error;

      const { error } = await supabase.from("profiles").update({ avatar_url: path }).eq("id", profileId);
      if (error) throw error;

      await queryClient.invalidateQueries({ queryKey: ["club-members"] });
      await queryClient.invalidateQueries({ queryKey: ["members"] });
      await queryClient.invalidateQueries({ queryKey: ["member-profiles"] });
      await queryClient.invalidateQueries({ queryKey: ["profile"] });
      toast.success("Profile pic updated.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't change that pic.");
    } finally {
      setBusy(false);
      if (fileInput.current) fileInput.current.value = "";
    }
  }

  return (
    <div className="relative shrink-0">
      <div className="size-20 overflow-hidden rounded-2xl border border-border bg-muted sm:size-24">
        {resolved.data ? (
          <img
            src={resolved.data}
            alt={`${displayName} profile photo`}
            className="size-full object-cover"
            loading="lazy"
          />
        ) : (
          <div className="grid size-full place-items-center">
            <UserRound className="size-8 text-muted-foreground" />
          </div>
        )}
      </div>

      {canChange ? (
        <>
          <button
            type="button"
            onClick={() => fileInput.current?.click()}
            disabled={busy}
            aria-label={`Change ${displayName}'s profile pic`}
            className="absolute -bottom-2 -right-2 grid size-8 place-items-center rounded-full border border-border bg-card text-foreground shadow transition hover:border-primary/60 active:scale-95 disabled:opacity-60"
          >
            {busy ? <Loader2 className="size-4 animate-spin" /> : <Camera className="size-4" />}
          </button>
          <input
            ref={fileInput}
            type="file"
            accept="image/*"
            hidden
            onChange={(event) => void upload(event.target.files?.[0])}
          />
        </>
      ) : null}
    </div>
  );
}
