import { getAuthUserId } from "@convex-dev/auth/server";
import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

// --- Study Groups & Discord-style Channels ---

export const listGroups = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];

    const groups = await ctx.db.query("studyGroups").order("desc").collect();
    return Promise.all(
      groups.map(async (g) => {
        const channels = await ctx.db
          .query("groupChannels")
          .withIndex("by_group", (q) => q.eq("groupId", g._id))
          .collect();
        return {
          ...g,
          isMember: g.memberIds.includes(userId),
          isAdmin: g.adminId === userId,
          memberCount: g.memberIds.length,
          channels,
        };
      }),
    );
  },
});

export const createGroup = mutation({
  args: {
    name: v.string(),
    subjectId: v.string(),
    motto: v.string(),
    subChannels: v.array(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");
    const user = await ctx.db.get(userId);
    const adminName = user?.displayName ?? user?.name ?? "Student";

    const groupId = await ctx.db.insert("studyGroups", {
      name: args.name.trim(),
      subjectId: args.subjectId,
      motto: args.motto.trim() || "SHS WASSCE study group",
      adminId: userId,
      adminName,
      memberIds: [userId],
      createdAt: Date.now(),
    });

    const generalId = await ctx.db.insert("groupChannels", {
      groupId,
      name: "general",
      description: "Open chat for everyone in the group",
      isGeneral: true,
      adminOnlyPost: false,
      createdAt: Date.now(),
    });

    await ctx.db.insert("groupMessages", {
      groupId,
      channelId: generalId,
      senderId: userId,
      senderName: adminName,
      senderSchool: user?.school ?? "SHS Ghana",
      isAdmin: true,
      text: `Created ${args.name.trim()}. Welcome everyone — share past questions, notes, and prep dates here.`,
      createdAt: Date.now(),
    });

    for (const raw of args.subChannels) {
      const slug = raw
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9\- ]/g, "")
        .replace(/\s+/g, "-");
      if (!slug || slug === "general") continue;
      const adminOnly = slug.includes("announce") || slug.includes("news");
      await ctx.db.insert("groupChannels", {
        groupId,
        name: slug,
        description: adminOnly
          ? "Admin-only class notices and Edu News alerts"
          : `Focused sub-group for #${slug}`,
        isGeneral: false,
        adminOnlyPost: adminOnly,
        createdAt: Date.now(),
      });
    }

    return groupId;
  },
});

export const joinGroup = mutation({
  args: { groupId: v.id("studyGroups") },
  handler: async (ctx, { groupId }) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");
    const group = await ctx.db.get(groupId);
    if (!group) throw new Error("Group not found");
    if (!group.memberIds.includes(userId)) {
      await ctx.db.patch(groupId, { memberIds: [...group.memberIds, userId] });
    }
  },
});

export const addSubChannel = mutation({
  args: {
    groupId: v.id("studyGroups"),
    name: v.string(),
    description: v.string(),
    adminOnlyPost: v.boolean(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");
    const group = await ctx.db.get(args.groupId);
    if (!group || group.adminId !== userId) {
      throw new Error("Only the group admin can create sub-groups");
    }
    const slug = args.name
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9\- ]/g, "")
      .replace(/\s+/g, "-");
    if (!slug) throw new Error("Channel name required");

    return await ctx.db.insert("groupChannels", {
      groupId: args.groupId,
      name: slug,
      description: args.description.trim() || `Sub-group #${slug}`,
      isGeneral: false,
      adminOnlyPost: args.adminOnlyPost,
      createdAt: Date.now(),
    });
  },
});

export const listChannelMessages = query({
  args: { channelId: v.id("groupChannels") },
  handler: async (ctx, { channelId }) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];
    const msgs = await ctx.db
      .query("groupMessages")
      .withIndex("by_channel", (q) => q.eq("channelId", channelId))
      .order("asc")
      .collect();
    return msgs.map((m) => ({ ...m, isMe: m.senderId === userId }));
  },
});

export const sendMessage = mutation({
  args: {
    groupId: v.id("studyGroups"),
    channelId: v.id("groupChannels"),
    text: v.string(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");
    const [user, group, channel] = await Promise.all([
      ctx.db.get(userId),
      ctx.db.get(args.groupId),
      ctx.db.get(args.channelId),
    ]);
    if (!group || !channel) throw new Error("Channel not found");
    if (channel.adminOnlyPost && group.adminId !== userId) {
      throw new Error("Only the group admin can post in this channel");
    }
    const clean = args.text.trim();
    if (!clean) return;

    await ctx.db.insert("groupMessages", {
      groupId: args.groupId,
      channelId: args.channelId,
      senderId: userId,
      senderName: user?.displayName ?? user?.name ?? "Student",
      senderSchool: user?.school ?? "SHS Ghana",
      isAdmin: group.adminId === userId,
      text: clean,
      createdAt: Date.now(),
    });
  },
});

// --- Group-Admin Scheduled Assigned Classes ---

export const listAssignedClasses = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return [];
    return await ctx.db
      .query("assignedClasses")
      .withIndex("by_scheduled")
      .order("asc")
      .collect();
  },
});

export const scheduleAssignedClass = mutation({
  args: {
    groupId: v.id("studyGroups"),
    subjectId: v.string(),
    title: v.string(),
    scheduledAt: v.number(),
    youtubeVideoId: v.string(),
    prepNote: v.string(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");
    const [user, group] = await Promise.all([
      ctx.db.get(userId),
      ctx.db.get(args.groupId),
    ]);
    if (!group || group.adminId !== userId) {
      throw new Error("Only the group admin can assign a class date");
    }

    return await ctx.db.insert("assignedClasses", {
      groupId: group._id,
      groupName: group.name,
      subjectId: args.subjectId,
      title: args.title.trim(),
      hostId: userId,
      hostName: user?.displayName ?? user?.name ?? "Group Admin",
      scheduledAt: args.scheduledAt,
      youtubeVideoId: args.youtubeVideoId.trim(),
      prepNote: args.prepNote.trim(),
      createdAt: Date.now(),
    });
  },
});

// --- Real Student Friend Requests ---

export const listFriendsAndRequests = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return { friends: [], incoming: [], outgoing: [] };

    const sent = await ctx.db
      .query("friendships")
      .withIndex("by_requester", (q) => q.eq("requesterId", userId))
      .collect();
    const received = await ctx.db
      .query("friendships")
      .withIndex("by_addressee", (q) => q.eq("addresseeId", userId))
      .collect();

    const now = Date.now();
    const hydrate = async (otherId: typeof userId, fId: (typeof sent)[0]["_id"]) => {
      const u = await ctx.db.get(otherId);
      return {
        friendshipId: fId,
        uid: otherId,
        displayName: u?.displayName ?? u?.name ?? "Student",
        school: u?.school ?? "SHS Ghana",
        formLevel: u?.formLevel ?? "SHS 3",
        focusSubjects: u?.focusSubjects ?? [],
        avatarColor: u?.avatarColor ?? "#B44722",
        isOnline: Boolean(u?.lastSeenAt && now - u.lastSeenAt < 5 * 60 * 1000),
      };
    };

    const friends = await Promise.all([
      ...sent.filter((f) => f.status === "accepted").map((f) => hydrate(f.addresseeId, f._id)),
      ...received.filter((f) => f.status === "accepted").map((f) => hydrate(f.requesterId, f._id)),
    ]);
    const incoming = await Promise.all(
      received.filter((f) => f.status === "pending").map((f) => hydrate(f.requesterId, f._id)),
    );
    const outgoing = await Promise.all(
      sent.filter((f) => f.status === "pending").map((f) => hydrate(f.addresseeId, f._id)),
    );

    return { friends, incoming, outgoing };
  },
});

export const sendFriendRequest = mutation({
  args: { targetUid: v.id("users") },
  handler: async (ctx, { targetUid }) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");
    if (userId === targetUid) throw new Error("Cannot add yourself");

    const existing = await ctx.db
      .query("friendships")
      .withIndex("by_requester", (q) => q.eq("requesterId", userId))
      .collect();
    if (existing.some((f) => f.addresseeId === targetUid)) return;

    await ctx.db.insert("friendships", {
      requesterId: userId,
      addresseeId: targetUid,
      status: "pending",
      createdAt: Date.now(),
    });
  },
});

export const respondFriendRequest = mutation({
  args: {
    friendshipId: v.id("friendships"),
    accept: v.boolean(),
  },
  handler: async (ctx, { friendshipId, accept }) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");
    const row = await ctx.db.get(friendshipId);
    if (!row || row.addresseeId !== userId) throw new Error("Request not found");
    if (accept) {
      await ctx.db.patch(friendshipId, { status: "accepted" });
    } else {
      await ctx.db.delete(friendshipId);
    }
  },
});
