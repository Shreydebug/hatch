import { randomBytes, scrypt as scryptCb } from "node:crypto";
import { unlink } from "node:fs/promises";
import path from "node:path";
import { MongoClient, ObjectId } from "mongodb";
import {
  isProduction,
  loadEnvFiles,
  mongoDbName,
  resolveMongoUri,
} from "./env.mjs";
import { writeSampleArt } from "./sample-art.mjs";
import {
  SAMPLE_FOLLOWS,
  SAMPLE_PROJECTS,
  SAMPLE_REPORTS,
  SAMPLE_TOPICS,
  SAMPLE_USERS,
} from "./sample-data.mjs";

/**
 * Development seed for HATCH.
 *
 * The seed is deliberately boring and explicit:
 *  - it refuses to run with NODE_ENV=production;
 *  - it keeps the documented demo/admin accounts and their ids;
 *  - every sample document is labelled, so a reset removes only seeded content;
 *  - sample art is generated into /public/samples and referenced by URL rather
 *    than pretending to be a user upload;
 *  - denormalised counters are rebuilt from the documents that actually exist.
 *
 * Run `npm run seed` to create missing content, or `npm run seed:reset` to
 * rebuild the sample world. Real accounts and projects are left alone.
 */

const SEED_VERSION = 1;
const SEED_META_ID = "sample-content";
const DAY_MS = 86_400_000;

function log(message) {
  console.log(`[hatch:seed] ${message}`);
}

function daysAgo(days) {
  return new Date(Date.now() - days * DAY_MS);
}

function usernameLower(username) {
  return username.trim().toLowerCase();
}

function lowerTags(tags) {
  return [...new Set(tags.map((tag) => tag.trim().toLowerCase()))];
}

function scryptAsync(password, salt, keyLength, options) {
  return new Promise((resolve, reject) => {
    scryptCb(password, salt, keyLength, options, (error, derivedKey) => {
      if (error) reject(error);
      else resolve(derivedKey);
    });
  });
}

async function hashPassword(password) {
  const salt = randomBytes(16);
  const hash = await scryptAsync(password.normalize("NFKC"), salt, 64, {
    N: 32768,
    r: 8,
    p: 1,
    maxmem: 128 * 1024 * 1024,
  });
  return `scrypt$32768$8$1$${salt.toString("base64")}$${hash.toString("base64")}`;
}

function snapshotAsset(asset) {
  return {
    id: asset._id,
    url: asset.url,
    mimeType: asset.mimeType,
    width: asset.width,
    height: asset.height,
    assetType: asset.assetType,
    alt: asset.alt,
  };
}

function sameId(a, b) {
  return Boolean(a && b && a.equals(b));
}

async function insertIfAny(collection, docs) {
  if (docs.length) await collection.insertMany(docs);
}

async function findFixture(users, spec) {
  const matches = await users
    .find({
      $or: [
        { email: spec.email },
        { usernameLower: usernameLower(spec.username) },
      ],
    })
    .toArray();
  const distinct = new Map(matches.map((user) => [user._id.toHexString(), user]));
  if (distinct.size > 1) {
    throw new Error(
      `The ${spec.username} fixture is ambiguous: its email and username belong to different accounts. ` +
        "Resolve the conflict before seeding.",
    );
  }
  return [...distinct.values()][0] ?? null;
}

async function assertNoSampleConflicts(users, protectedIds) {
  for (const spec of SAMPLE_USERS.filter((user) => user.isSample)) {
    const matches = await users
      .find({
        $or: [
          { email: spec.email },
          { usernameLower: usernameLower(spec.username) },
        ],
      })
      .toArray();
    for (const existing of matches) {
      if (existing.isSample) continue;
      if (protectedIds.has(existing._id.toHexString())) continue;
      throw new Error(
        `Cannot seed sample user @${spec.username}: ${existing.email} already uses that username or email. ` +
          "Choose a different sample identity or remove the conflicting development account.",
      );
    }
  }
}

async function removeLocalStorageFiles(assets) {
  const root = path.resolve(
    process.env.HATCH_STORAGE_DIR || path.join(process.cwd(), ".uploads"),
  );
  for (const asset of assets) {
    if (!asset.storageKey || asset.storageDriver === "s3") continue;
    if (
      !/^assets\/\d{4}\/\d{2}\/[a-f0-9-]{36}\.(webp|gif|mp4|webm)$/.test(
        asset.storageKey,
      )
    ) {
      continue;
    }
    const full = path.resolve(root, asset.storageKey);
    if (full !== root && !full.startsWith(root + path.sep)) continue;
    try {
      await unlink(full);
    } catch (error) {
      if (error?.code !== "ENOENT") {
        log(`could not remove local file ${asset.storageKey}: ${error.message}`);
      }
    }
  }
}

async function removeOldSampleContent(db, fixtureIds) {
  const users = db.collection("users");
  const projects = db.collection("projects");
  const versions = db.collection("project_versions");
  const assets = db.collection("project_assets");
  const comments = db.collection("comments");
  const votes = db.collection("votes");
  const bookmarks = db.collection("bookmarks");
  const follows = db.collection("follows");
  const notifications = db.collection("notifications");
  const reports = db.collection("reports");
  const moderationActions = db.collection("moderation_actions");
  const sessions = db.collection("sessions");

  const protectedIds = new Set(fixtureIds.map((id) => id.toHexString()));
  const oldSampleUsers = await users
    .find({ isSample: true }, { projection: { _id: 1 } })
    .toArray();
  const sampleUserIds = oldSampleUsers
    .map((user) => user._id)
    .filter((id) => !protectedIds.has(id.toHexString()));
  const sampleProjects = await projects
    .find({ isSample: true }, { projection: { _id: 1 } })
    .toArray();
  const sampleProjectIds = sampleProjects.map((project) => project._id);
  const sampleComments = await comments
    .find(
      {
        $or: [
          { seed: true },
          { targetId: { $in: sampleProjectIds } },
          { authorId: { $in: sampleUserIds } },
        ],
      },
      { projection: { _id: 1 } },
    )
    .toArray();
  const sampleCommentIds = sampleComments.map((comment) => comment._id);

  const assetsToDelete = await assets
    .find({
      $or: [
        { isSample: true },
        { ownerId: { $in: sampleUserIds } },
        { projectId: { $in: sampleProjectIds } },
      ],
    })
    .toArray();

  await sessions.deleteMany({ userId: { $in: sampleUserIds } });
  await notifications.deleteMany({
    $or: [
      { seed: true },
      { recipientId: { $in: sampleUserIds } },
      { actorId: { $in: sampleUserIds } },
      { projectId: { $in: sampleProjectIds } },
    ],
  });
  const sampleReports = await reports
    .find(
      {
        $or: [
          { seed: true },
          { reporterId: { $in: sampleUserIds } },
          { targetId: { $in: [...sampleProjectIds, ...sampleCommentIds] } },
        ],
      },
      { projection: { _id: 1 } },
    )
    .toArray();
  const sampleReportIds = sampleReports.map((report) => report._id);
  await reports.deleteMany({ _id: { $in: sampleReportIds } });
  await moderationActions.deleteMany({
    $or: [
      { seed: true },
      { moderatorId: { $in: sampleUserIds } },
      {
        targetId: {
          $in: [
            ...sampleProjectIds,
            ...sampleCommentIds,
            ...sampleReportIds,
            ...sampleUserIds,
          ],
        },
      },
    ],
  });
  await votes.deleteMany({
    $or: [
      { seed: true },
      { userId: { $in: sampleUserIds } },
      { targetType: "project", targetId: { $in: sampleProjectIds } },
      { targetType: "comment", targetId: { $in: sampleCommentIds } },
    ],
  });
  await bookmarks.deleteMany({
    $or: [
      { seed: true },
      { userId: { $in: sampleUserIds } },
      { targetId: { $in: sampleProjectIds } },
    ],
  });
  await follows.deleteMany({
    $or: [
      { seed: true },
      { followerId: { $in: sampleUserIds } },
      { followingId: { $in: sampleUserIds } },
    ],
  });
  await comments.deleteMany({
    $or: [
      { seed: true },
      { authorId: { $in: sampleUserIds } },
      { targetId: { $in: sampleProjectIds } },
    ],
  });
  await versions.deleteMany({
    $or: [
      { isSample: true },
      { projectId: { $in: sampleProjectIds } },
    ],
  });
  await assets.deleteMany({
    $or: [
      { isSample: true },
      { ownerId: { $in: sampleUserIds } },
      { projectId: { $in: sampleProjectIds } },
    ],
  });
  await projects.deleteMany({ isSample: true });
  await users.deleteMany({ _id: { $in: sampleUserIds } });

  await removeLocalStorageFiles(assetsToDelete);

  return {
    sampleUserIds,
    sampleProjectIds,
    sampleCommentIds,
  };
}

async function seedFixturesAndUsers(db, art) {
  const users = db.collection("users");
  const assets = db.collection("project_assets");
  const now = new Date();
  const fixtureSpecs = SAMPLE_USERS.filter((user) => !user.isSample);
  const sampleSpecs = SAMPLE_USERS.filter((user) => user.isSample);

  const fixtureDocs = new Map();
  const protectedIds = new Set();
  for (const spec of fixtureSpecs) {
    const existing = await findFixture(users, spec);
    if (existing) protectedIds.add(existing._id.toHexString());
    const doc = {
      _id: existing?._id ?? new ObjectId(),
      username: spec.username,
      usernameLower: usernameLower(spec.username),
      displayName: spec.displayName,
      email: spec.email,
      // Seed fixtures are documented credentials. Resetting the password here
      // keeps the README honest even if a previous session changed it.
      passwordHash: await hashPassword(spec.password),
      avatarAssetId: null,
      avatarUrl: null,
      bio: spec.bio,
      ...(spec.website ? { website: spec.website } : {}),
      ...(spec.location ? { location: spec.location } : {}),
      skills: spec.skills,
      interests: spec.interests,
      role: spec.role,
      status: "active",
      profileVisibility: spec.profileVisibility,
      projectCount: 0,
      followerCount: 0,
      followingCount: 0,
      helpfulReceivedCount: 0,
      resolvedFeedbackCount: 0,
      isSample: false,
      createdAt: existing?.createdAt ?? daysAgo(spec.joinedDaysAgo),
      updatedAt: now,
    };
    if (existing) {
      await users.replaceOne({ _id: existing._id }, doc);
    } else {
      await users.insertOne(doc);
    }
    fixtureDocs.set(spec.key, doc);
  }

  await assertNoSampleConflicts(users, protectedIds);

  const samplePasswordHash = await hashPassword(
    randomBytes(32).toString("base64url"),
  );
  const sampleDocs = sampleSpecs.map((spec) => ({
    _id: new ObjectId(),
    username: spec.username,
    usernameLower: usernameLower(spec.username),
    displayName: spec.displayName,
    email: spec.email,
    passwordHash: samplePasswordHash,
    avatarAssetId: null,
    avatarUrl: null,
    bio: spec.bio,
    ...(spec.website ? { website: spec.website } : {}),
    ...(spec.location ? { location: spec.location } : {}),
    skills: spec.skills,
    interests: spec.interests,
    role: spec.role,
    status: "active",
    profileVisibility: spec.profileVisibility,
    projectCount: 0,
    followerCount: 0,
    followingCount: 0,
    helpfulReceivedCount: 0,
    resolvedFeedbackCount: 0,
    isSample: true,
    createdAt: daysAgo(spec.joinedDaysAgo),
    updatedAt: now,
  }));
  await insertIfAny(users, sampleDocs);

  const allUsers = [...fixtureDocs.values(), ...sampleDocs];
  const userByKey = new Map();
  for (const spec of fixtureSpecs) userByKey.set(spec.key, fixtureDocs.get(spec.key));
  for (const doc of sampleDocs) {
    const spec = sampleSpecs.find((entry) => entry.username === doc.username);
    userByKey.set(spec.key, doc);
  }

  const avatarAssets = [];
  for (const spec of SAMPLE_USERS) {
    const user = userByKey.get(spec.key);
    const avatar = art.avatars.get(spec.key);
    if (!user || !avatar) continue;
    const asset = {
      _id: new ObjectId(),
      ownerId: user._id,
      projectId: null,
      url: avatar.url,
      originalFilename: `avatar-${spec.key}.svg`,
      mimeType: "image/svg+xml",
      sizeBytes: avatar.sizeBytes,
      width: 240,
      height: 240,
      assetType: "avatar",
      alt: `${spec.displayName} profile avatar`,
      isSample: true,
      createdAt: user.createdAt,
    };
    avatarAssets.push(asset);
    user.avatarAssetId = asset._id;
    user.avatarUrl = asset.url;
  }
  await insertIfAny(assets, avatarAssets);
  for (const asset of avatarAssets) {
    await users.updateOne(
      { _id: asset.ownerId },
      { $set: { avatarAssetId: asset._id, avatarUrl: asset.url } },
    );
  }

  return { userByKey, allUsers };
}

async function seedTopics(db) {
  const topics = db.collection("topics");
  const now = new Date();
  for (const topic of SAMPLE_TOPICS) {
    const existing = await topics.findOne({ slug: topic.slug });
    const doc = {
      slug: topic.slug,
      name: topic.name,
      description: topic.description,
      ...(topic.category ? { category: topic.category } : {}),
      technologies: topic.technologies,
      order: topic.order,
      createdAt: existing?.createdAt ?? now,
      seed: true,
    };
    if (existing) {
      await topics.updateOne({ _id: existing._id }, { $set: doc });
    } else {
      await topics.insertOne({ _id: new ObjectId(), ...doc });
    }
  }
  await topics.deleteMany({
    seed: true,
    slug: { $nin: SAMPLE_TOPICS.map((topic) => topic.slug) },
  });
}

async function seedProjects(db, art, userByKey) {
  const projects = db.collection("projects");
  const assets = db.collection("project_assets");
  const versions = db.collection("project_versions");
  const assetDocs = [];
  const projectRecords = [];

  for (const spec of SAMPLE_PROJECTS) {
    const owner = userByKey.get(spec.owner);
    if (!owner) throw new Error(`Unknown sample owner: ${spec.owner}`);
    const artProject = art.projects.get(spec.key);
    if (!artProject) throw new Error(`Missing sample art for ${spec.key}`);

    const projectId = new ObjectId();
    const earliestVersion = spec.versions.length
      ? Math.min(...spec.versions.map((version) => daysAgo(version.daysAgo).getTime()))
      : null;
    const latestVersion = spec.versions.length
      ? Math.max(...spec.versions.map((version) => daysAgo(version.daysAgo).getTime()))
      : null;
    const createdAt =
      spec.createdDaysAgo !== undefined
        ? daysAgo(spec.createdDaysAgo)
        : earliestVersion !== null
          ? new Date(earliestVersion - DAY_MS)
          : daysAgo(30);
    const updatedAt =
      spec.updatedDaysAgo !== undefined
        ? daysAgo(spec.updatedDaysAgo)
        : latestVersion !== null
          ? new Date(latestVersion)
          : createdAt;
    const publishedAt =
      spec.status === "published" || spec.status === "archived"
        ? earliestVersion !== null
          ? new Date(earliestVersion)
          : createdAt
        : null;

    const coverAsset = {
      _id: new ObjectId(),
      ownerId: owner._id,
      projectId,
      url: artProject.cover.url,
      originalFilename: `${spec.key}-cover.svg`,
      mimeType: "image/svg+xml",
      sizeBytes: artProject.cover.sizeBytes,
      width: artProject.cover.width,
      height: artProject.cover.height,
      assetType: "cover",
      alt: `${spec.title} sample cover`,
      isSample: true,
      createdAt,
    };
    const screenshotAssets = artProject.screenshots.map((screenshot, index) => ({
      _id: new ObjectId(),
      ownerId: owner._id,
      projectId,
      url: screenshot.url,
      originalFilename: `${spec.key}-${String(index + 1).padStart(2, "0")}.svg`,
      mimeType: "image/svg+xml",
      sizeBytes: screenshot.sizeBytes,
      width: screenshot.width,
      height: screenshot.height,
      assetType: "screenshot",
      alt: `${spec.title} sample interface study ${index + 1}`,
      isSample: true,
      createdAt,
    }));
    assetDocs.push(coverAsset, ...screenshotAssets);

    const versionRecords = spec.versions.map((version) => {
      const versionId = new ObjectId();
      const versionCreatedAt = daysAgo(version.daysAgo);
      const doc = {
        _id: versionId,
        projectId,
        versionLabel: version.label,
        changeSummary: version.changeSummary,
        titleSnapshot: spec.title,
        taglineSnapshot: version.tagline ?? spec.tagline,
        descriptionSnapshot: version.description ?? spec.description,
        stageSnapshot: version.stage ?? spec.stage,
        categorySnapshot: spec.category,
        technologiesSnapshot: spec.technologies,
        assetSnapshot: screenshotAssets.map(snapshotAsset),
        coverSnapshot: snapshotAsset(coverAsset),
        ...(spec.demoUrl ? { demoUrlSnapshot: spec.demoUrl } : {}),
        ...(spec.repositoryUrl ? { repositoryUrlSnapshot: spec.repositoryUrl } : {}),
        ...(spec.docsUrl ? { docsUrlSnapshot: spec.docsUrl } : {}),
        previewTypeSnapshot: spec.previewType,
        authorId: owner._id,
        linkedFeedbackIds: [],
        isSample: true,
        createdAt: versionCreatedAt,
      };
      return { doc, spec: version };
    });

    const project = {
      _id: projectId,
      slug: spec.slug,
      ownerId: owner._id,
      collaboratorIds: [],
      title: spec.title,
      tagline: spec.tagline,
      description: spec.description,
      category: spec.category,
      technologies: spec.technologies,
      technologiesLower: lowerTags(spec.technologies),
      stage: spec.stage,
      coverAssetId: coverAsset._id,
      assetIds: screenshotAssets.map((asset) => asset._id),
      ...(spec.repositoryUrl ? { repositoryUrl: spec.repositoryUrl } : {}),
      ...(spec.demoUrl ? { demoUrl: spec.demoUrl } : {}),
      ...(spec.docsUrl ? { docsUrl: spec.docsUrl } : {}),
      resources: spec.resources,
      previewType: spec.previewType,
      feedbackRequested: spec.feedbackRequested,
      ...(spec.feedbackRequested && spec.feedbackPrompt
        ? { feedbackPrompt: spec.feedbackPrompt }
        : {}),
      visibility: spec.visibility,
      status: spec.status,
      currentVersionId: versionRecords.length
        ? versionRecords[versionRecords.length - 1].doc._id
        : null,
      versionNumber: versionRecords.length,
      voteScore: (spec.upvoters?.length ?? 0) - (spec.downvoters?.length ?? 0),
      upvoteCount: spec.upvoters?.length ?? 0,
      downvoteCount: spec.downvoters?.length ?? 0,
      commentCount: 0,
      bookmarkCount: spec.bookmarkedBy?.length ?? 0,
      helpfulCount: 0,
      resolvedCount: 0,
      viewCount: spec.viewCount ?? 0,
      moderationStatus: "visible",
      isSample: true,
      publishedAt,
      deletedAt: null,
      createdAt,
      updatedAt,
    };

    projectRecords.push({
      project,
      spec,
      coverAsset,
      screenshotAssets,
      versionRecords,
    });
  }

  await insertIfAny(assets, assetDocs);
  await insertIfAny(projects, projectRecords.map((record) => record.project));
  await insertIfAny(
    versions,
    projectRecords.flatMap((record) =>
      record.versionRecords.map((version) => version.doc),
    ),
  );

  return projectRecords;
}

async function seedCommentsAndVotes(db, projectRecords, userByKey) {
  const comments = db.collection("comments");
  const votes = db.collection("votes");
  const commentDocs = [];
  const commentVoteDocs = [];
  const commentByKey = new Map();
  const projectByKey = new Map(
    projectRecords.map((record) => [record.spec.key, record]),
  );

  for (const record of projectRecords) {
    const { project, spec, versionRecords } = record;
    const versionByLabel = new Map(
      versionRecords.map((version) => [version.spec.label, version.doc]),
    );
    for (const commentSpec of spec.comments) {
      const author = userByKey.get(commentSpec.author);
      if (!author) throw new Error(`Unknown comment author: ${commentSpec.author}`);
      const parent = commentSpec.parent
        ? commentByKey.get(commentSpec.parent)
        : null;
      if (commentSpec.parent && !parent) {
        throw new Error(`Unknown comment parent: ${commentSpec.parent}`);
      }
      const resolvedVersion = commentSpec.resolved
        ? versionByLabel.get(commentSpec.resolved)
        : null;
      if (commentSpec.resolved && !resolvedVersion) {
        throw new Error(
          `Comment ${commentSpec.key} resolves in missing version ${commentSpec.resolved}.`,
        );
      }
      const helpfulBy =
        commentSpec.helpful && !sameId(author._id, project.ownerId)
          ? [project.ownerId]
          : [];
      const createdAt = daysAgo(commentSpec.daysAgo);
      const comment = {
        _id: new ObjectId(),
        targetType: "project",
        targetId: project._id,
        authorId: author._id,
        parentId: parent?._id ?? null,
        rootId: parent ? parent.rootId ?? parent._id : null,
        depth: parent ? 1 : 0,
        replyToUserId: parent?.authorId ?? null,
        body: commentSpec.body,
        score: commentSpec.upvoters?.length ?? 0,
        helpfulCount: helpfulBy.length,
        helpfulBy,
        resolved: Boolean(resolvedVersion),
        resolvedAt: resolvedVersion?.createdAt ?? null,
        addressedInVersionId: resolvedVersion?._id ?? null,
        status: commentSpec.status ?? "active",
        editedAt: null,
        createdAt,
        updatedAt: createdAt,
        seed: true,
      };
      commentDocs.push(comment);
      commentByKey.set(commentSpec.key, comment);

      for (const voterKey of commentSpec.upvoters ?? []) {
        const voter = userByKey.get(voterKey);
        if (!voter) throw new Error(`Unknown comment voter: ${voterKey}`);
        commentVoteDocs.push({
          _id: new ObjectId(),
          userId: voter._id,
          targetType: "comment",
          targetId: comment._id,
          value: 1,
          createdAt: new Date(createdAt.getTime() + 3_600_000),
          updatedAt: new Date(createdAt.getTime() + 3_600_000),
          seed: true,
        });
      }
    }
  }

  await insertIfAny(comments, commentDocs);
  await insertIfAny(votes, commentVoteDocs);

  const projectVoteDocs = [];
  const bookmarkDocs = [];
  for (const record of projectRecords) {
    const { project, spec } = record;
    const publishedFloor = project.publishedAt?.getTime() ?? 0;
    let voteIndex = 0;
    for (const [value, keys] of [
      [1, spec.upvoters ?? []],
      [-1, spec.downvoters ?? []],
    ]) {
      for (const voterKey of keys) {
        const voter = userByKey.get(voterKey);
        if (!voter) throw new Error(`Unknown project voter: ${voterKey}`);
        if (sameId(voter._id, project.ownerId)) {
          throw new Error(`Sample project ${spec.key} has a self-vote.`);
        }
        const createdAt = new Date(
          Math.max(
            publishedFloor,
            daysAgo(1 + (voteIndex % 9)).getTime(),
          ),
        );
        projectVoteDocs.push({
          _id: new ObjectId(),
          userId: voter._id,
          targetType: "project",
          targetId: project._id,
          value,
          createdAt,
          updatedAt: createdAt,
          seed: true,
        });
        voteIndex += 1;
      }
    }
    let bookmarkIndex = 0;
    for (const bookmarkerKey of spec.bookmarkedBy ?? []) {
      const bookmarker = userByKey.get(bookmarkerKey);
      if (!bookmarker) throw new Error(`Unknown bookmarker: ${bookmarkerKey}`);
      const createdAt = new Date(
        Math.max(
          publishedFloor,
          daysAgo(1 + (bookmarkIndex % 14)).getTime(),
        ),
      );
      bookmarkDocs.push({
        _id: new ObjectId(),
        userId: bookmarker._id,
        targetType: "project",
        targetId: project._id,
        createdAt,
        seed: true,
      });
      bookmarkIndex += 1;
    }
  }
  await insertIfAny(votes, projectVoteDocs);
  await insertIfAny(db.collection("bookmarks"), bookmarkDocs);

  for (const record of projectRecords) {
    const { project, versionRecords } = record;
    const active = commentDocs.filter(
      (comment) => comment.targetId.equals(project._id) && comment.status === "active",
    );
    const helpfulCount = active.reduce(
      (total, comment) => total + comment.helpfulBy.length,
      0,
    );
    const resolvedCount = active.filter((comment) => comment.resolved).length;
    await db.collection("projects").updateOne(
      { _id: project._id },
      {
        $set: {
          commentCount: active.length,
          helpfulCount,
          resolvedCount,
        },
      },
    );

    for (const version of versionRecords) {
      const linkedFeedbackIds = active
        .filter((comment) =>
          sameId(comment.addressedInVersionId, version.doc._id),
        )
        .map((comment) => comment._id);
      if (linkedFeedbackIds.length) {
        await db.collection("project_versions").updateOne(
          { _id: version.doc._id },
          { $set: { linkedFeedbackIds } },
        );
      }
    }
  }

  return { commentByKey, projectByKey };
}

async function seedFollows(db, userByKey) {
  const follows = db.collection("follows");
  const docs = [];
  for (const [index, [followerKey, followingKey]] of SAMPLE_FOLLOWS.entries()) {
    const follower = userByKey.get(followerKey);
    const following = userByKey.get(followingKey);
    if (!follower || !following) {
      throw new Error(`Unknown follow pair: ${followerKey} -> ${followingKey}`);
    }
    if (sameId(follower._id, following._id)) {
      throw new Error(`Sample follow pair is a self-follow: ${followerKey}`);
    }
    const createdAt = daysAgo(2 + (index % 32));
    docs.push({
      _id: new ObjectId(),
      followerId: follower._id,
      followingId: following._id,
      createdAt,
      seed: true,
    });
  }
  await insertIfAny(follows, docs);
  return docs;
}

async function seedReports(db, userByKey, commentByKey, projectByKey) {
  const reports = db.collection("reports");
  const moderationActions = db.collection("moderation_actions");
  const reportDocs = [];
  const actionDocs = [];

  for (const spec of SAMPLE_REPORTS) {
    const reporter = userByKey.get(spec.reporter);
    if (!reporter) throw new Error(`Unknown reporter: ${spec.reporter}`);
    let targetId = null;
    if (spec.targetType === "project") {
      targetId = projectByKey.get(spec.targetKey)?.project._id ?? null;
    } else if (spec.targetType === "comment") {
      targetId = commentByKey.get(spec.targetKey)?._id ?? null;
    }
    if (!targetId) {
      throw new Error(`Report ${spec.key} points at a missing target.`);
    }
    const moderator = spec.moderator ? userByKey.get(spec.moderator) : null;
    const resolvedAt =
      spec.resolvedDaysAgo !== undefined ? daysAgo(spec.resolvedDaysAgo) : null;
    const report = {
      _id: new ObjectId(),
      reporterId: reporter._id,
      targetType: spec.targetType,
      targetId,
      reason: spec.reason,
      details: spec.details,
      status: spec.status,
      moderatorId: moderator?._id ?? null,
      moderatorNote: spec.moderatorNote ?? "",
      resolvedAt,
      createdAt: daysAgo(spec.daysAgo),
      seed: true,
    };
    reportDocs.push(report);

    if (resolvedAt && moderator) {
      actionDocs.push({
        _id: new ObjectId(),
        moderatorId: moderator._id,
        action: spec.status === "dismissed" ? "report.dismiss" : "report.reviewed",
        targetType: "report",
        targetId: report._id,
        note: spec.moderatorNote ?? "",
        metadata: {
          reportedTargetType: spec.targetType,
          reportedTargetId: targetId.toHexString(),
        },
        createdAt: resolvedAt,
        seed: true,
      });
    }
  }

  const spamComment = commentByKey.get("threshold-spam");
  const admin = userByKey.get("admin");
  if (spamComment && admin) {
    actionDocs.push({
      _id: new ObjectId(),
      moderatorId: admin._id,
      action: "comment.hidden",
      targetType: "comment",
      targetId: spamComment._id,
      note: "Promotional comment hidden pending review.",
      metadata: { reason: "spam" },
      createdAt: daysAgo(1.1),
      seed: true,
    });
  }

  await insertIfAny(reports, reportDocs);
  await insertIfAny(moderationActions, actionDocs);
  return { reportDocs };
}

function buildNotifications({
  projectRecords,
  userByKey,
  commentByKey,
  followDocs,
}) {
  const notifications = new Map();
  const add = (input) => {
    if (!input.recipient || (input.actor && sameId(input.recipient._id, input.actor._id))) {
      return;
    }
    const key = [
      input.recipient._id.toHexString(),
      input.type,
      input.targetType,
      input.targetId?.toHexString() ?? "",
      input.message,
    ].join("|");
    if (notifications.has(key)) return;
    notifications.set(key, {
      _id: new ObjectId(),
      recipientId: input.recipient._id,
      actorId: input.actor?._id ?? null,
      type: input.type,
      targetType: input.targetType,
      targetId: input.targetId ?? null,
      projectId: input.projectId ?? null,
      href: input.href,
      message: input.message,
      readAt: null,
      createdAt: input.createdAt,
      seed: true,
    });
  };

  for (const record of projectRecords) {
    const { project, spec, versionRecords } = record;
    const owner = userByKey.get(spec.owner);
    const projectComments = [...commentByKey.values()].filter((comment) =>
      comment.targetId.equals(project._id),
    );
    for (const comment of projectComments) {
      if (comment.status !== "active") continue;
      const authorSpec = SAMPLE_USERS.find((user) =>
        sameId(userByKey.get(user.key)?._id, comment.authorId),
      );
      const author = authorSpec ? userByKey.get(authorSpec.key) : null;
      if (!author) continue;
      const href = `/project/${project.slug}#comment-${comment._id.toHexString()}`;

      if (owner && !sameId(owner._id, author._id)) {
        add({
          recipient: owner,
          actor: author,
          type: "comment",
          targetType: "comment",
          targetId: comment._id,
          projectId: project._id,
          href,
          message: `${author.username} commented on ${project.title}.`,
          createdAt: comment.createdAt,
        });
      }

      if (comment.parentId) {
        const parent = [...commentByKey.values()].find((entry) =>
          entry._id.equals(comment.parentId),
        );
        if (parent) {
          const parentAuthorSpec = SAMPLE_USERS.find((user) =>
            sameId(userByKey.get(user.key)?._id, parent.authorId),
          );
          const parentAuthor = parentAuthorSpec
            ? userByKey.get(parentAuthorSpec.key)
            : null;
          if (parentAuthor) {
            add({
              recipient: parentAuthor,
              actor: author,
              type: "reply",
              targetType: "comment",
              targetId: comment._id,
              projectId: project._id,
              href,
              message: `${author.username} replied to your comment on ${project.title}.`,
              createdAt: comment.createdAt,
            });
          }
        }
      }

      for (const match of comment.body.matchAll(/(^|[^\w@])@([a-zA-Z0-9_]{3,30})\b/g)) {
        const mentioned = userByKey.get(match[2].toLowerCase());
        if (!mentioned) continue;
        add({
          recipient: mentioned,
          actor: author,
          type: "mention",
          targetType: "comment",
          targetId: comment._id,
          projectId: project._id,
          href,
          message: `${author.username} mentioned you in ${project.title}.`,
          createdAt: comment.createdAt,
        });
      }

      if (comment.helpfulCount > 0 && owner && !sameId(owner._id, author._id)) {
        add({
          recipient: author,
          actor: owner,
          type: "helpful",
          targetType: "comment",
          targetId: comment._id,
          projectId: project._id,
          href,
          message: `${owner.username} marked your feedback on ${project.title} as helpful.`,
          createdAt: new Date(comment.createdAt.getTime() + 3_600_000),
        });
      }

      if (comment.resolved && owner && !sameId(owner._id, author._id)) {
        const version = comment.addressedInVersionId
          ? versionRecords.find((entry) =>
              sameId(entry.doc._id, comment.addressedInVersionId),
            )?.doc
          : null;
        add({
          recipient: author,
          actor: owner,
          type: "resolved",
          targetType: "version",
          targetId: version?._id ?? comment._id,
          projectId: project._id,
          href: version
            ? `/project/${project.slug}?v=${version._id.toHexString()}`
            : href,
          message: version
            ? `Your feedback was linked in ${version.versionLabel} of ${project.title}.`
            : `Your feedback on ${project.title} was marked resolved.`,
          createdAt: version?.createdAt ?? comment.resolvedAt ?? comment.createdAt,
        });
      }
    }

    if ([10, 50, 100, 500].includes(project.upvoteCount)) {
      add({
        recipient: owner,
        actor: null,
        type: "milestone",
        targetType: "project",
        targetId: project._id,
        projectId: project._id,
        href: `/project/${project.slug}`,
        message: `${project.title} reached ${project.upvoteCount} upvotes.`,
        createdAt: new Date(
          (project.publishedAt?.getTime() ?? Date.now()) + 2 * DAY_MS,
        ),
      });
    }
  }

  for (const follow of followDocs) {
    const followerSpec = SAMPLE_USERS.find((user) =>
      sameId(userByKey.get(user.key)?._id, follow.followerId),
    );
    const followingSpec = SAMPLE_USERS.find((user) =>
      sameId(userByKey.get(user.key)?._id, follow.followingId),
    );
    if (!followerSpec || !followingSpec) continue;
    const follower = userByKey.get(followerSpec.key);
    const following = userByKey.get(followingSpec.key);
    add({
      recipient: following,
      actor: follower,
      type: "follow",
      targetType: "user",
      targetId: follower._id,
      href: `/u/${follower.username}`,
      message: `${follower.username} started following you.`,
      createdAt: follow.createdAt,
    });
  }

  const spamComment = commentByKey.get("threshold-spam");
  const admin = userByKey.get("admin");
  const ravi = userByKey.get("ravi");
  const threshold = projectRecords.find(
    (record) => record.spec.key === "threshold",
  );
  if (spamComment && admin && ravi && threshold) {
    add({
      recipient: ravi,
      actor: admin,
      type: "moderation",
      targetType: "comment",
      targetId: spamComment._id,
      projectId: threshold.project._id,
      href: `/project/${threshold.project.slug}`,
      message: `A moderator hid your comment on ${threshold.project.title}.`,
      createdAt: daysAgo(1.1),
    });
  }

  const docs = [...notifications.values()].sort(
    (a, b) => b.createdAt.getTime() - a.createdAt.getTime(),
  );
  const perRecipient = new Map();
  const now = Date.now();
  for (const notification of docs) {
    const recipient = notification.recipientId.toHexString();
    const count = perRecipient.get(recipient) ?? 0;
    perRecipient.set(recipient, count + 1);
    if (count >= 4) {
      notification.readAt = new Date(
        Math.min(now, notification.createdAt.getTime() + 3_600_000),
      );
    }
  }
  return docs;
}

async function recomputeCounters(db) {
  const projects = db.collection("projects");
  const users = db.collection("users");
  const votes = db.collection("votes");
  const comments = db.collection("comments");
  const bookmarks = db.collection("bookmarks");
  const follows = db.collection("follows");

  const voteRows = await votes
    .aggregate([
      { $match: { targetType: "project" } },
      {
        $group: {
          _id: { targetId: "$targetId", value: "$value" },
          count: { $sum: 1 },
        },
      },
    ])
    .toArray();
  const voteMap = new Map();
  for (const row of voteRows) {
    const id = row._id.targetId.toHexString();
    const entry = voteMap.get(id) ?? { up: 0, down: 0 };
    if (row._id.value === 1) entry.up = row.count;
    if (row._id.value === -1) entry.down = row.count;
    voteMap.set(id, entry);
  }

  const commentRows = await comments
    .aggregate([
      { $match: { status: "active" } },
      {
        $group: {
          _id: "$targetId",
          count: { $sum: 1 },
          helpful: { $sum: { $size: { $ifNull: ["$helpfulBy", []] } } },
          resolved: { $sum: { $cond: ["$resolved", 1, 0] } },
        },
      },
    ])
    .toArray();
  const commentMap = new Map(commentRows.map((row) => [row._id.toHexString(), row]));

  const bookmarkRows = await bookmarks
    .aggregate([{ $group: { _id: "$targetId", count: { $sum: 1 } } }])
    .toArray();
  const bookmarkMap = new Map(
    bookmarkRows.map((row) => [row._id.toHexString(), row.count]),
  );

  const projectDocs = await projects.find({}).toArray();
  if (projectDocs.length) {
    await projects.bulkWrite(
      projectDocs.map((project) => {
        const id = project._id.toHexString();
        const vote = voteMap.get(id) ?? { up: 0, down: 0 };
        const comment = commentMap.get(id);
        return {
          updateOne: {
            filter: { _id: project._id },
            update: {
              $set: {
                upvoteCount: vote.up,
                downvoteCount: vote.down,
                voteScore: vote.up - vote.down,
                commentCount: comment?.count ?? 0,
                helpfulCount: comment?.helpful ?? 0,
                resolvedCount: comment?.resolved ?? 0,
                bookmarkCount: bookmarkMap.get(id) ?? 0,
              },
            },
          },
        };
      }),
    );
  }

  const followerRows = await follows
    .aggregate([{ $group: { _id: "$followingId", count: { $sum: 1 } } }])
    .toArray();
  const followerMap = new Map(
    followerRows.map((row) => [row._id.toHexString(), row.count]),
  );
  const followingRows = await follows
    .aggregate([{ $group: { _id: "$followerId", count: { $sum: 1 } } }])
    .toArray();
  const followingMap = new Map(
    followingRows.map((row) => [row._id.toHexString(), row.count]),
  );
  const projectRows = await projects
    .aggregate([
      { $match: { status: { $in: ["published", "archived"] } } },
      { $group: { _id: "$ownerId", count: { $sum: 1 } } },
    ])
    .toArray();
  const projectCountMap = new Map(
    projectRows.map((row) => [row._id.toHexString(), row.count]),
  );
  const helpfulRows = await comments
    .aggregate([
      { $match: { status: "active" } },
      {
        $group: {
          _id: "$authorId",
          helpful: { $sum: { $size: { $ifNull: ["$helpfulBy", []] } } },
          resolved: { $sum: { $cond: ["$resolved", 1, 0] } },
        },
      },
    ])
    .toArray();
  const helpfulMap = new Map(
    helpfulRows.map((row) => [
      row._id.toHexString(),
      { helpful: row.helpful, resolved: row.resolved },
    ]),
  );

  const userDocs = await users.find({}).toArray();
  if (userDocs.length) {
    await users.bulkWrite(
      userDocs.map((user) => {
        const id = user._id.toHexString();
        const received = helpfulMap.get(id) ?? { helpful: 0, resolved: 0 };
        return {
          updateOne: {
            filter: { _id: user._id },
            update: {
              $set: {
                projectCount: projectCountMap.get(id) ?? 0,
                followerCount: followerMap.get(id) ?? 0,
                followingCount: followingMap.get(id) ?? 0,
                helpfulReceivedCount: received.helpful,
                resolvedFeedbackCount: received.resolved,
              },
            },
          },
        };
      }),
    );
  }
}

async function seed(db) {
  const seedMeta = db.collection("seed_meta");
  const art = await writeSampleArt();

  const fixtureSpecs = SAMPLE_USERS.filter((user) => !user.isSample);
  const fixtureIds = [];
  for (const spec of fixtureSpecs) {
    const existing = await findFixture(db.collection("users"), spec);
    if (existing) fixtureIds.push(existing._id);
  }

  await removeOldSampleContent(db, fixtureIds);
  await seedMeta.deleteOne({ _id: SEED_META_ID });

  const { userByKey } = await seedFixturesAndUsers(db, art);
  await seedTopics(db);
  const projectRecords = await seedProjects(db, art, userByKey);
  const { commentByKey, projectByKey } = await seedCommentsAndVotes(
    db,
    projectRecords,
    userByKey,
  );
  const followDocs = await seedFollows(db, userByKey);
  const { reportDocs } = await seedReports(
    db,
    userByKey,
    commentByKey,
    projectByKey,
  );

  const notificationDocs = buildNotifications({
    projectRecords,
    userByKey,
    commentByKey,
    followDocs,
  });
  await insertIfAny(db.collection("notifications"), notificationDocs);

  await recomputeCounters(db);

  const projectIds = projectRecords.map((record) => record.project._id);
  const versionIds = projectRecords.flatMap((record) =>
    record.versionRecords.map((version) => version.doc._id),
  );
  const commentIds = [...commentByKey.values()].map((comment) => comment._id);
  const sampleUserIds = SAMPLE_USERS.filter((user) => user.isSample).map(
    (user) => userByKey.get(user.key)._id,
  );
  const allUserIds = SAMPLE_USERS.map((user) => userByKey.get(user.key)._id);

  await seedMeta.replaceOne(
    { _id: SEED_META_ID },
    {
      _id: SEED_META_ID,
      version: SEED_VERSION,
      completedAt: new Date(),
      database: db.databaseName,
      counts: {
        users: allUserIds.length,
        sampleUsers: sampleUserIds.length,
        projects: projectIds.length,
        versions: versionIds.length,
        comments: commentIds.length,
        reports: reportDocs.length,
        notifications: notificationDocs.length,
      },
      userIds: allUserIds,
      sampleUserIds,
      projectIds,
      versionIds,
      commentIds,
      topicSlugs: SAMPLE_TOPICS.map((topic) => topic.slug),
    },
    { upsert: true },
  );

  return {
    counts: {
      users: allUserIds.length,
      sampleUsers: sampleUserIds.length,
      projects: projectIds.length,
      versions: versionIds.length,
      comments: commentIds.length,
      reports: reportDocs.length,
      notifications: notificationDocs.length,
    },
    projectRecords,
  };
}

async function main() {
  loadEnvFiles();
  if (isProduction()) {
    throw new Error(
      "Refusing to seed sample content with NODE_ENV=production. This script is for local development and preview databases only.",
    );
  }

  const reset = process.argv.includes("--reset");
  const uri = resolveMongoUri();
  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 8_000 });
  await client.connect();
  const db = client.db(mongoDbName());

  try {
    const meta = await db.collection("seed_meta").findOne({ _id: SEED_META_ID });
    if (meta?.version === SEED_VERSION && !reset) {
      log(
        `sample content is already seeded (version ${SEED_VERSION}); use --reset to rebuild it`,
      );
      return;
    }

    if (meta) {
      log(`rebuilding sample content (seed version ${SEED_VERSION})`);
    } else {
      log("seeding sample content");
    }

    const result = await seed(db);
    log("done");
    log(
      `${result.counts.projects} projects, ${result.counts.versions} versions, ` +
        `${result.counts.comments} comments, ${result.counts.reports} reports`,
    );
    log("demo@hatch.dev / hatch-demo-2026");
    log("admin@hatch.dev / hatch-admin-2026");
    log(
      "Sample accounts and projects are development fixtures. Never seed a production database.",
    );
  } finally {
    await client.close();
  }
}

main().catch((error) => {
  console.error(`[hatch:seed] ${error instanceof Error ? error.message : error}`);
  if (error instanceof Error && error.stack) {
    console.error(error.stack);
  }
  process.exitCode = 1;
});
