import React from "react";
import {
  EntryFrame,
  EntryLink,
  EntryNote,
} from "../../../shared/components/EntryUI";
import { SchoolHero } from "../../../shared/components/CampusArtwork";
import { VPFrame } from "../../../shared/components/VPUI";
import { colors } from "../../../shared/theme/tokens";

export function ClubsScreen({ navigation, route }: any) {
  const content = (
    <>
      <SchoolHero
        title="Your campus clubs."
        body="A new place for your college communities."
      />
      <EntryNote tint={colors.lavender}>
        Coming soon! Discover clubs from your college and find your people. Club
        roles and member management will arrive in a future update.
      </EntryNote>
      <EntryLink label="Go back" onPress={() => navigation.goBack()} />
    </>
  );
  return route?.params?.admin ? (
    <VPFrame navigation={navigation} title="COLLEGE CLUBS" permission="groups">
      {content}
    </VPFrame>
  ) : (
    <EntryFrame
      navigation={navigation}
      title="COLLEGE CLUBS"
      subtitle="Something new is coming."
    >
      {content}
    </EntryFrame>
  );
}
