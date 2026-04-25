import { Button } from "@/features/shared/components/button";
import { EmptyState } from "@/features/shared/components/empty-state";

export default function Home() {
  return (
    <EmptyState
      title="Your reading desk is ready."
      description="Import a local PDF to begin building a private library with bookmarks, settings, and reading progress."
      action={<Button>Import a PDF</Button>}
    />
  );
}
