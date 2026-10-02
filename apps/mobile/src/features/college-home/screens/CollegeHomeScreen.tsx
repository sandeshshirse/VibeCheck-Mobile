import React, { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Image, StyleSheet, Text, View } from "react-native";
import { Frame } from "../../dna/screens/LabScreens";
import { useAdmin } from "../../admin-onboarding/state/Admin";
import { useOnboarding } from "../../onboarding/state/Onboarding";
import { useVP, VPPoll } from "../../vp-control/state/VP";
import { useTribes } from "../../tribes/state/Tribes";
import { Plan, tribes } from "../../tribes/data/tribes";
import { BrandMark, currentBrand } from "../../../shared/components/BrandUI";
import { SchoolDoodle } from "../../../shared/components/CampusArtwork";
import { TribeDoodle } from "../../../shared/components/TribeArtwork";
import {
  Action,
  Heading,
  PrimaryAction,
} from "../../../shared/components/Primitives";
import { Icon } from "../../../shared/components/Artwork";
import {
  colors as c,
  fonts as f,
  radius,
  spacing,
} from "../../../shared/theme/tokens";
import { navigateStudentRoute } from "../../../navigation/studentRoutes.cjs";
import {
  canSubmitPollVote,
  getPollStatus,
  togglePollOption,
} from "../data/pollModel.cjs";

type Announcement = {
  id: string;
  title: string;
  body: string;
  author: string;
  date: string;
  created: number;
  media?: string;
};
type FeedPoll = VPPoll;

function PreviewBadge({ children = "PREVIEW" }: { children?: string }) {
  return (
    <View style={s.badge}>
      <Text style={s.badgeText}>{children}</Text>
    </View>
  );
}

function dateLabel(timestamp: number) {
  if (!Number.isFinite(timestamp) || timestamp <= 0) return "Date not provided";
  return new Intl.DateTimeFormat(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(timestamp);
}

function PollCard({ poll }: { poll: FeedPoll }) {
  const [selected, setSelected] = useState<string[]>([]);
  const [vote, setVote] = useState<string[] | null>(null);
  const [showResults, setShowResults] = useState(false);
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    setSelected([]);
    setVote(null);
    setShowResults(false);
  }, [poll.id]);
  useEffect(() => {
    if (poll.ends <= Date.now()) return;
    const timeout = setTimeout(
      () => setNow(Date.now()),
      Math.min(poll.ends - Date.now(), 2_147_000_000),
    );
    return () => clearTimeout(timeout);
  }, [poll.ends, now]);

  const status = getPollStatus(poll, vote, now);
  const resultsVisible = showResults || status !== "active";
  const mayVote = canSubmitPollVote(poll, selected, now) && status === "active";
  return (
    <View style={s.card}>
      <View style={s.cardTop}>
        <Text style={s.eyebrow}>CAMPUS POLL</Text>
        <PreviewBadge>DEMO VOTE</PreviewBadge>
      </View>
      <Text accessibilityRole="header" style={s.cardTitle}>
        {poll.question}
      </Text>
      <Text style={s.muted}>
        {poll.multiple ? "Choose all that fit" : "Choose one"} · voting stays on
        this screen
      </Text>
      <View style={s.options}>
        {poll.options.map((option) => {
          const activeSelection =
            status === "active" && selected.includes(option);
          const votedSelection = vote?.includes(option) ?? false;
          return (
            <Action
              key={option}
              label={`${activeSelection ? "Unselect" : "Select"} poll answer ${option}`}
              disabled={status !== "active"}
              selected={activeSelection}
              onPress={() =>
                setSelected((current) =>
                  togglePollOption(poll, current, option),
                )
              }
              style={[
                s.option,
                (activeSelection || (resultsVisible && votedSelection)) &&
                  s.optionSelected,
              ]}
            >
              <Text style={s.optionText}>{option}</Text>
              {resultsVisible && votedSelection && (
                <Text style={s.resultMark}>YOUR DEMO CHOICE</Text>
              )}
              {activeSelection && <Icon name="check" size={18} />}
            </Action>
          );
        })}
      </View>
      {status === "closed" ? (
        <Text accessibilityLiveRegion="polite" style={s.muted}>
          This poll is closed. Campus-wide results are not available in this
          preview.
        </Text>
      ) : status === "voted" ? (
        <Text accessibilityLiveRegion="polite" style={s.muted}>
          Demo vote saved on this screen only. Campus-wide results are not
          connected.
        </Text>
      ) : (
        <>
          <PrimaryAction
            label="Submit demo vote"
            disabled={!mayVote}
            onPress={() => {
              if (canSubmitPollVote(poll, selected, now))
                setVote([...selected]);
            }}
          />
          <Action
            label={showResults ? "Hide poll results" : "Show poll results"}
            onPress={() => setShowResults((value) => !value)}
            style={s.textAction}
          >
            <Text style={s.linkText}>
              {showResults ? "Hide preview results" : "View preview results"}
            </Text>
          </Action>
          {resultsVisible && (
            <Text style={s.muted}>
              No campus totals are available in this local demo.
            </Text>
          )}
        </>
      )}
      <Text style={s.tiny}>
        {status === "closed" ? "CLOSED" : "ACTIVE PREVIEW"}
      </Text>
    </View>
  );
}

export function CollegeHomeScreen({ navigation }: any) {
  const admin = useAdmin();
  const onboarding = useOnboarding();
  const vp = useVP();
  const tribeState = useTribes();
  const [showAllPlans, setShowAllPlans] = useState(false);
  const brand = currentBrand(admin.data);
  const collegeName = brand.name.trim() || onboarding.college.name;
  const announcements = useMemo<Announcement[]>(() => {
    const published = vp.data.announcements
      .filter((item) => item.audience === "All Souls")
      .map((item) => ({
        id: item.id,
        title: item.title,
        body: item.body,
        author: vp.data.displayName || "College VP",
        date: dateLabel(item.created),
        created: item.created,
        media: item.media,
      }));
    const earlier = admin.data.announcements.map((item, index) => ({
      id: `earlier-${index}`,
      title: item.title,
      body: item.body,
      author: "College VP",
      date: "Date not provided",
      created: 0,
    }));
    return [...published, ...earlier].sort((a, b) => b.created - a.created);
  }, [vp.data.announcements, vp.data.displayName, admin.data.announcements]);
  const polls = useMemo<FeedPoll[]>(() => {
    const published: FeedPoll[] = vp.data.polls
      .filter((poll) => poll.audience === "All Souls")
      .map((poll) => ({ ...poll }));
    const earlier: FeedPoll[] = admin.data.polls.map((poll, index) => ({
      id: `earlier-poll-${index}`,
      question: poll.question,
      options: [...poll.options],
      multiple: false,
      audience: "All Souls",
      ends: 0,
      closed: false,
      created: 0,
    }));
    return [...published, ...earlier].sort((a, b) => b.created - a.created);
  }, [vp.data.polls, admin.data.polls]);
  const latestPoll =
    polls.find(
      (poll) => !poll.closed && (!poll.ends || poll.ends > Date.now()),
    ) ?? polls[0];
  const upcoming = showAllPlans
    ? tribeState.plans
    : tribeState.plans.slice(0, 3);
  const recentActivity = tribeState.messages
    .slice()
    .sort((a, b) => b.time - a.time)
    .filter(
      (message, index, messages) =>
        messages.findIndex((item) => item.tribe === message.tribe) === index,
    )
    .slice(0, 3);
  const loading = !admin.loaded || !vp.ready || !tribeState.ready;

  return (
    <Frame
      navigation={navigation}
      title="CAMPUS FEED"
      brand="VIBECHECK / YOUR CAMPUS"
      hideBack
    >
      <View style={s.brandHeader}>
        <BrandMark config={brand} size={56} />
        <View style={s.brandCopy}>
          <Text style={s.collegeName}>{collegeName}</Text>
          <Text style={s.campusLabel}>YOUR COLLEGE COMMUNITY</Text>
        </View>
        <PreviewBadge>LOCAL PREVIEW</PreviewBadge>
      </View>

      <View style={s.welcome}>
        <View style={s.welcomeCopy}>
          <Text style={s.welcomeKicker}>GOOD TO SEE YOU</Text>
          <Text style={s.welcomeTitle}>Your campus, in the loop.</Text>
          <Text style={s.muted}>
            The little things happening around your college.
          </Text>
        </View>
        <View style={s.schoolArt}>
          <SchoolDoodle size={166} />
        </View>
      </View>

      {loading ? (
        <ActivityIndicator
          accessibilityLabel="Loading your college feed"
          color={c.purple}
        />
      ) : (
        <>
          <Heading>Pinned announcement</Heading>
          {announcements[0] ? (
            <Action
              label={`Read pinned announcement: ${announcements[0].title}`}
              onPress={() =>
                navigation.navigate("HomeAnnouncement", announcements[0])
              }
              style={[s.card, { backgroundColor: c.yellow }]}
            >
              <View style={s.cardTop}>
                <Text style={s.eyebrow}>
                  FROM {announcements[0].author.toUpperCase()}
                </Text>
                <Icon name="star" size={18} fill={c.yellow} />
              </View>
              <Text style={s.cardTitle}>{announcements[0].title}</Text>
              <Text style={s.muted} numberOfLines={2}>
                {announcements[0].body}
              </Text>
              <View style={s.inline}>
                <Text style={s.tiny}>{announcements[0].date}</Text>
                <Text style={s.linkText}>Read announcement →</Text>
              </View>
            </Action>
          ) : (
            <View style={s.emptyCard}>
              <Text style={s.cardTitle}>No announcement pinned yet.</Text>
              <Text style={s.muted}>
                Campus updates will show here when your college shares them.
              </Text>
            </View>
          )}

          <Heading>Active poll</Heading>
          {latestPoll ? (
            <PollCard key={latestPoll.id} poll={latestPoll} />
          ) : (
            <View style={s.emptyCard}>
              <Text style={s.cardTitle}>No campus poll is open.</Text>
              <Text style={s.muted}>
                When a poll is available, you can choose an answer here. Votes
                in this preview are not sent or saved.
              </Text>
            </View>
          )}

          <Heading aside="From Tribes">Upcoming campus plans</Heading>
          {upcoming.length ? (
            <View style={s.stack}>
              {upcoming.map((plan) => (
                <PlanCard key={plan.id} plan={plan} navigation={navigation} />
              ))}
            </View>
          ) : (
            <View style={s.emptyCard}>
              <Text style={s.cardTitle}>No plans on the calendar.</Text>
              <Text style={s.muted}>
                Study sessions, trips and movie nights from Tribes will appear
                here.
              </Text>
              <PrimaryAction
                label="Browse Tribes"
                onPress={() => navigateStudentRoute(navigation, "Tribes")}
              />
            </View>
          )}
          {tribeState.plans.length > 3 && (
            <Action
              label={
                showAllPlans
                  ? "Show fewer campus plans"
                  : "Show all campus plans"
              }
              onPress={() => setShowAllPlans((value) => !value)}
              style={s.textAction}
            >
              <Text style={s.linkText}>
                {showAllPlans ? "Show fewer plans" : "See all plans"}
              </Text>
            </Action>
          )}

          <Heading aside="Your topic rooms">Recent Tribe activity</Heading>
          {recentActivity.length ? (
            <View style={s.stack}>
              {recentActivity.map((item) => {
                const tribe = tribes.find((entry) => entry.id === item.tribe);
                if (!tribe) return null;
                return (
                  <Action
                    key={item.id}
                    label={`Open ${tribe.title} Tribe`}
                    onPress={() =>
                      navigateStudentRoute(navigation, "TribeRoom", {
                        id: tribe.id,
                      })
                    }
                    style={[s.activityCard, { backgroundColor: tribe.color }]}
                  >
                    <TribeDoodle id={tribe.id} size={44} />
                    <View style={s.activityCopy}>
                      <Text style={s.eyebrow}>
                        {tribe.title.toUpperCase()} · PREVIEW
                      </Text>
                      <Text style={s.activityText} numberOfLines={2}>
                        {item.text}
                      </Text>
                    </View>
                    <Icon name="arrow" size={19} />
                  </Action>
                );
              })}
            </View>
          ) : (
            <View style={s.emptyCard}>
              <Text style={s.cardTitle}>Your Tribes are quiet for now.</Text>
              <Text style={s.muted}>
                Recent room activity will appear here when there are messages.
              </Text>
              <PrimaryAction
                label="Explore Tribes"
                onPress={() => navigateStudentRoute(navigation, "Tribes")}
              />
            </View>
          )}

          <Action
            label="College clubs · Coming soon"
            onPress={() => navigation.navigate("Clubs")}
            style={s.clubsCard}
          >
            <View style={s.clubsIcon}>
              <Icon name="star" size={24} fill={c.yellow} />
            </View>
            <View style={s.activityCopy}>
              <Text style={s.cardTitle}>College Clubs</Text>
              <Text style={s.muted}>
                Find a club for your next campus chapter.
              </Text>
            </View>
            <View style={s.comingSoon}>
              <Text style={s.tiny}>COMING SOON</Text>
            </View>
          </Action>
        </>
      )}
    </Frame>
  );
}

function PlanCard({ plan, navigation }: { plan: Plan; navigation: any }) {
  const tribe = tribes.find((item) => item.id === plan.tribe);
  return (
    <Action
      label={`Open plan ${plan.title} in ${tribe?.title ?? "Tribes"}`}
      onPress={() =>
        navigateStudentRoute(navigation, "TribePlan", { id: plan.id })
      }
      style={[s.planCard, { backgroundColor: tribe?.color ?? c.mint }]}
    >
      <View style={s.planIcon}>
        <Icon name="spark" size={21} />
      </View>
      <View style={s.activityCopy}>
        <Text style={s.eyebrow}>
          {tribe?.title.toUpperCase()} ·{" "}
          {plan.id.endsWith("-sample") ? "SAMPLE PLAN" : "CAMPUS PLAN"}
        </Text>
        <Text style={s.cardTitle}>{plan.title}</Text>
        <Text style={s.muted}>{plan.when}</Text>
        <Text style={s.small}>{plan.place}</Text>
      </View>
      <Icon name="arrow" size={19} />
    </Action>
  );
}

export function HomeAnnouncementScreen({ navigation, route }: any) {
  const item = route.params as Announcement | undefined;
  return (
    <Frame
      navigation={navigation}
      title="CAMPUS ANNOUNCEMENT"
      brand="VIBECHECK / YOUR CAMPUS"
    >
      {item?.title && item?.body ? (
        <View style={[s.card, { backgroundColor: c.yellow }]}>
          <Text style={s.eyebrow}>PINNED UPDATE</Text>
          <Text accessibilityRole="header" style={s.detailTitle}>
            {item.title}
          </Text>
          <Text style={s.muted}>
            By {item.author || "College VP"} ·{" "}
            {item.date || "Date not provided"}
          </Text>
          <Text style={s.announcementBody}>{item.body}</Text>
          {!!item.media && (
            <Image
              source={{ uri: item.media }}
              accessibilityLabel="Announcement image"
              style={s.announcementImage}
            />
          )}
          <Text style={s.tiny}>
            College feed preview · content is stored locally
          </Text>
        </View>
      ) : (
        <View style={s.emptyCard}>
          <Text style={s.cardTitle}>Announcement not found.</Text>
          <Text style={s.muted}>
            Return to Home to open the current pinned campus update.
          </Text>
          <PrimaryAction
            label="Back to campus feed"
            onPress={() => navigation.goBack()}
          />
        </View>
      )}
    </Frame>
  );
}

const s = StyleSheet.create({
  brandHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  brandCopy: { flex: 1, minWidth: 0, gap: 2 },
  collegeName: {
    fontFamily: f.display,
    fontSize: 20,
    lineHeight: 26,
    color: c.ink,
    flexShrink: 1,
  },
  campusLabel: {
    fontFamily: f.bold,
    fontSize: 9,
    letterSpacing: 1,
    color: c.muted,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: radius.pill,
    backgroundColor: c.lavender,
    borderWidth: 1,
    borderColor: c.ink,
    alignSelf: "flex-start",
  },
  badgeText: {
    fontFamily: f.bold,
    fontSize: 8,
    letterSpacing: 0.5,
    color: c.ink,
  },
  welcome: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 142,
    padding: spacing.sm,
    marginBottom: spacing.md,
    borderWidth: 1.5,
    borderColor: c.ink,
    borderRadius: radius.card,
    backgroundColor: c.lavender,
    overflow: "hidden",
  },
  welcomeCopy: { flex: 1, gap: 5 },
  welcomeKicker: {
    fontFamily: f.bold,
    fontSize: 9,
    letterSpacing: 1,
    color: c.muted,
  },
  welcomeTitle: {
    fontFamily: f.display,
    fontSize: 22,
    lineHeight: 27,
    color: c.ink,
  },
  schoolArt: {
    width: 122,
    height: 100,
    alignItems: "center",
    justifyContent: "center",
  },
  card: {
    padding: spacing.md,
    borderWidth: 1.5,
    borderColor: c.ink,
    borderRadius: radius.card,
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  cardTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  eyebrow: {
    fontFamily: f.bold,
    fontSize: 9,
    letterSpacing: 0.8,
    color: c.muted,
    flexShrink: 1,
  },
  cardTitle: {
    fontFamily: f.display,
    fontSize: 19,
    lineHeight: 25,
    color: c.ink,
    flexShrink: 1,
  },
  detailTitle: {
    fontFamily: f.display,
    fontSize: 28,
    lineHeight: 35,
    color: c.ink,
  },
  muted: {
    fontFamily: f.body,
    fontSize: 13,
    lineHeight: 20,
    color: c.muted,
    flexShrink: 1,
  },
  tiny: { fontFamily: f.bold, fontSize: 9, letterSpacing: 0.6, color: c.muted },
  small: {
    fontFamily: f.medium,
    fontSize: 11,
    lineHeight: 16,
    color: c.ink,
    flexShrink: 1,
  },
  inline: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: spacing.sm,
  },
  linkText: {
    fontFamily: f.bold,
    fontSize: 12,
    color: c.ink,
    textDecorationLine: "underline",
    flexShrink: 1,
  },
  textAction: {
    minHeight: 44,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    justifyContent: "center",
    alignItems: "center",
  },
  options: { gap: spacing.xs },
  option: {
    minHeight: 48,
    padding: spacing.sm,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: c.ink,
    borderRadius: radius.control,
    backgroundColor: c.paper,
  },
  optionSelected: { backgroundColor: c.mint },
  optionText: {
    flex: 1,
    fontFamily: f.medium,
    fontSize: 14,
    lineHeight: 20,
    color: c.ink,
    flexShrink: 1,
  },
  resultMark: {
    fontFamily: f.bold,
    fontSize: 8,
    color: c.purple,
    textAlign: "right",
  },
  emptyCard: {
    padding: spacing.md,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: c.line,
    borderRadius: radius.card,
    gap: spacing.sm,
    marginBottom: spacing.md,
    backgroundColor: c.paper,
  },
  stack: { gap: spacing.sm, marginBottom: spacing.md },
  planCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    padding: spacing.md,
    borderWidth: 1.5,
    borderColor: c.ink,
    borderRadius: radius.card,
  },
  planIcon: {
    width: 40,
    height: 40,
    borderRadius: 14,
    backgroundColor: c.paper,
    borderWidth: 1,
    borderColor: c.ink,
    alignItems: "center",
    justifyContent: "center",
  },
  activityCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    padding: spacing.sm,
    borderWidth: 1.5,
    borderColor: c.ink,
    borderRadius: radius.card,
  },
  activityCopy: { flex: 1, minWidth: 0, gap: spacing.xs },
  activityText: {
    fontFamily: f.medium,
    fontSize: 13,
    lineHeight: 18,
    color: c.ink,
    flexShrink: 1,
  },
  clubsCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    marginTop: spacing.sm,
    marginBottom: spacing.md,
    padding: spacing.md,
    borderWidth: 1.5,
    borderColor: c.ink,
    borderRadius: radius.card,
    backgroundColor: c.paper,
  },
  clubsIcon: {
    width: 42,
    height: 42,
    borderRadius: 15,
    backgroundColor: c.lavender,
    borderWidth: 1,
    borderColor: c.ink,
    alignItems: "center",
    justifyContent: "center",
  },
  comingSoon: {
    paddingHorizontal: 8,
    paddingVertical: 7,
    borderRadius: radius.pill,
    backgroundColor: c.yellow,
    borderWidth: 1,
    borderColor: c.ink,
  },
  announcementBody: {
    fontFamily: f.body,
    fontSize: 16,
    lineHeight: 25,
    color: c.ink,
    marginTop: spacing.sm,
  },
  announcementImage: {
    width: "100%",
    height: 180,
    resizeMode: "contain",
    borderRadius: radius.control,
  },
});
