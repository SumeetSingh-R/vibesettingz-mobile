import { Stack } from 'expo-router';

/** Members' screens that open on top of the tabs: a chart, a conversation, a person, settings. */
export default function MemberLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
