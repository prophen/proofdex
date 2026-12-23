import { buildCardData } from "@/lib/derive";
import { getMockBundle, GALLERY_HANDLES } from "@/lib/mock";
import { Gallery } from "./gallery";

export function ShowcaseGallery() {
  const cards = GALLERY_HANDLES.map((handle) => {
    const githubUsername = handle === "ari_explains" ? null : handle;
    return buildCardData({
      handle,
      githubUsername,
      ...getMockBundle(handle, githubUsername),
      isMock: true,
    });
  });

  return <Gallery cards={cards} />;
}
