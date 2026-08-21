import { useQuery } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";

/** Chat media lives in a private bucket, so we sign a short-lived URL to show it. */
export function ChatImage({ path }: { path: string }) {
  const signed = useQuery({
    queryKey: ["chat-media", path],
    staleTime: 45 * 60 * 1000,
    queryFn: async () => {
      const { data, error } = await supabase.storage.from("chat-media").createSignedUrl(path, 60 * 60);
      if (error) throw error;
      return data.signedUrl;
    },
  });

  if (!signed.data) {
    return <div className="mt-1 h-40 w-52 animate-pulse rounded-lg bg-muted" aria-hidden />;
  }

  return (
    <a href={signed.data} target="_blank" rel="noreferrer">
      <img
        src={signed.data}
        alt="Chat attachment"
        loading="lazy"
        className="mt-1 max-h-64 w-auto max-w-full rounded-lg border border-border"
      />
    </a>
  );
}
