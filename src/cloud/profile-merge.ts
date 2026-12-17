import { bindProfileId, mergeBests, pickNewerProfile } from "@/cloud/profile-sync";
import { mergeWallets } from "@/content/shop";
import {
  BEST_COURSE_IDS,
  DEFAULT_PROFILE_NAME,
  type BestCourseId,
  type Profile,
  type ProfileBest,
  walletFromProfile,
} from "@/profile/profile";

export function isDefaultLook(profile: Profile): boolean {
  return (
    profile.hat === 1 &&
    profile.hair === 0 &&
    profile.shirt === 0 &&
    profile.pants === 0 &&
    profile.shoes === 0 &&
    profile.discSlot === 2
  );
}

function pickName(source: Profile, dest: Profile): string {
  if (dest.name !== DEFAULT_PROFILE_NAME) return dest.name;
  if (source.name !== DEFAULT_PROFILE_NAME) return source.name;
  return dest.name;
}

function pickLook(source: Profile, dest: Profile): Profile {
  const sourceDefault = isDefaultLook(source);
  const destDefault = isDefaultLook(dest);
  if (sourceDefault && !destDefault) return dest;
  if (!sourceDefault && destDefault) return source;
  return pickNewerProfile(source, dest);
}

/** Keep clothes + personbästa from both uids. Never replace a custom look with a default. */
export function mergeProfiles(source: Profile | null, dest: Profile | null, destUid: string): Profile {
  if (!source && !dest) {
    throw new Error("Ingen profil att slå ihop");
  }
  if (!source) return bindProfileId(dest!, destUid);
  if (!dest) return bindProfileId(source, destUid);

  const look = pickLook(source, dest);
  const bests = mergeBests(source.bests, dest.bests);
  const wallet = mergeWallets(walletFromProfile(source), walletFromProfile(dest));
  return bindProfileId(
    {
      ...look,
      name: pickName(source, dest),
      bests,
      klirr: wallet.klirr,
      owned: [...wallet.owned],
      bagSlots: wallet.bagSlots,
    },
    destUid,
  );
}

export function withProfileBest(profile: Profile, best: ProfileBest & { courseId: string }): Profile {
  const courseId = best.courseId as BestCourseId;
  if (!(BEST_COURSE_IDS as readonly string[]).includes(courseId)) return profile;
  const merged = mergeBests(profile.bests, {
    [courseId]: { total: best.total, toPar: best.toPar, finishedAt: best.finishedAt },
  });
  return { ...profile, bests: merged, updatedAt: best.finishedAt };
}
