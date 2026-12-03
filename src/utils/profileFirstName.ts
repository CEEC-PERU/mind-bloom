import type { Profile, UserInfo } from '../interfaces/UserInterfaces';

export function getProfileFirstName(profile: Profile | UserInfo | null | undefined): string | undefined {
  return profile && 'first_name' in profile ? profile.first_name : undefined;
}
