import type { Config, Context } from "@netlify/functions";
import { eq } from "drizzle-orm";
import { db } from "../../db/index.js";
import { users } from "../../db/schema.js";

// Game Config
const MINING_RATES = {
  1: 0.05, // KSM/hour
  2: 0.08,
  3: 0.12,
  4: 0.18,
  5: 0.25,
  6: 0.40,
};

const MINING_UPGRADE_COSTS = {
  1: 0.2, // Cost to go to L2
  2: 0.5,
  3: 1.2,
  4: 3.0,
  5: 7.0,
};

const STORAGE_CAPACITIES = {
  1: 0.2, // Max KSM
  2: 0.4,
  3: 0.8,
  4: 1.5,
  5: 3.0,
  6: 6.0,
};

const STORAGE_UPGRADE_COSTS = {
  1: 0.15, // Cost to go to L2
  2: 0.4,
  3: 1.0,
  4: 2.5,
  5: 6.0,
};

// Helper to calculate current unclaimed rewards
function calculateMining(user: typeof users.$inferSelect) {
  const now = new Date();
  const lastClaim = new Date(user.lastClaimAt);
  const secondsPassed = Math.max(0, (now.getTime() - lastClaim.getTime()) / 1000);

  const hourlyRate = MINING_RATES[user.miningLevel as keyof typeof MINING_RATES] || 0.05;
  const miningRatePerSecond = hourlyRate / 3600;
  const capacity = STORAGE_CAPACITIES[user.storageLevel as keyof typeof STORAGE_CAPACITIES] || 0.2;

  const unclaimed = secondsPassed * miningRatePerSecond;
  const unclaimedCapped = Math.min(unclaimed, capacity);

  return {
    unclaimedKsm: unclaimedCapped,
    capacity,
    hourlyRate,
    secondsPassed,
    isFull: unclaimed >= capacity,
  };
}

export default async (req: Request, context: Context) => {
  // CORS Preflight headers
  const corsHeaders = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  };

  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const url = new URL(req.url);
  const path = url.pathname;

  try {
    // 1. GET /api/user (fetch or create user)
    if (req.method === "GET" && path.endsWith("/user")) {
      const telegramId = url.searchParams.get("telegramId");
      const username = url.searchParams.get("username") || "Miner";

      if (!telegramId) {
        return Response.json({ error: "Missing telegramId" }, { status: 400, headers: corsHeaders });
      }

      // Check database
      let [user] = await db.select().from(users).where(eq(users.telegramId, telegramId));

      if (!user) {
        // Create new user
        [user] = await db.insert(users).values({
          telegramId,
          username,
          ksmBalance: 0.0,
          miningLevel: 1,
          storageLevel: 1,
          lastClaimAt: new Date(),
        }).returning();
      }

      const { unclaimedKsm, capacity, hourlyRate } = calculateMining(user);

      return Response.json({
        user,
        unclaimedKsm,
        capacity,
        hourlyRate,
        miningUpgradeCost: MINING_UPGRADE_COSTS[user.miningLevel as keyof typeof MINING_UPGRADE_COSTS] || null,
        storageUpgradeCost: STORAGE_UPGRADE_COSTS[user.storageLevel as keyof typeof STORAGE_UPGRADE_COSTS] || null,
      }, { headers: corsHeaders });
    }

    // 2. POST /api/claim (claim KSM)
    if (req.method === "POST" && path.endsWith("/claim")) {
      const { telegramId } = await req.json();

      if (!telegramId) {
        return Response.json({ error: "Missing telegramId" }, { status: 400, headers: corsHeaders });
      }

      const [user] = await db.select().from(users).where(eq(users.telegramId, telegramId));
      if (!user) {
        return Response.json({ error: "User not found" }, { status: 404, headers: corsHeaders });
      }

      const { unclaimedKsm, capacity, hourlyRate } = calculateMining(user);

      if (unclaimedKsm < 0.000001) {
        return Response.json({ error: "Nothing to claim yet" }, { status: 400, headers: corsHeaders });
      }

      // Update database
      const newBalance = user.ksmBalance + unclaimedKsm;
      const [updatedUser] = await db.update(users)
        .set({
          ksmBalance: newBalance,
          lastClaimAt: new Date(),
        })
        .where(eq(users.telegramId, telegramId))
        .returning();

      return Response.json({
        user: updatedUser,
        claimedAmount: unclaimedKsm,
        unclaimedKsm: 0.0,
        capacity,
        hourlyRate,
        miningUpgradeCost: MINING_UPGRADE_COSTS[updatedUser.miningLevel as keyof typeof MINING_UPGRADE_COSTS] || null,
        storageUpgradeCost: STORAGE_UPGRADE_COSTS[updatedUser.storageLevel as keyof typeof STORAGE_UPGRADE_COSTS] || null,
      }, { headers: corsHeaders });
    }

    // 3. POST /api/upgrade (upgrade mining rate or storage)
    if (req.method === "POST" && path.endsWith("/upgrade")) {
      const { telegramId, type } = await req.json();

      if (!telegramId || !type) {
        return Response.json({ error: "Missing telegramId or type" }, { status: 400, headers: corsHeaders });
      }

      const [user] = await db.select().from(users).where(eq(users.telegramId, telegramId));
      if (!user) {
        return Response.json({ error: "User not found" }, { status: 404, headers: corsHeaders });
      }

      // Auto-claim first so they don't lose pending rewards
      const { unclaimedKsm } = calculateMining(user);
      const balanceWithClaim = user.ksmBalance + unclaimedKsm;

      if (type === "mining") {
        const currentLevel = user.miningLevel;
        if (currentLevel >= 6) {
          return Response.json({ error: "Mining speed is already at maximum level 6" }, { status: 400, headers: corsHeaders });
        }

        const cost = MINING_UPGRADE_COSTS[currentLevel as keyof typeof MINING_UPGRADE_COSTS];
        if (balanceWithClaim < cost) {
          return Response.json({ error: `Insufficient KSM. Need ${cost} KSM to upgrade to Level ${currentLevel + 1}` }, { status: 400, headers: corsHeaders });
        }

        const [updatedUser] = await db.update(users)
          .set({
            ksmBalance: balanceWithClaim - cost,
            miningLevel: currentLevel + 1,
            lastClaimAt: new Date(), // Reset claim timer
          })
          .where(eq(users.telegramId, telegramId))
          .returning();

        const newMiningStats = calculateMining(updatedUser);

        return Response.json({
          user: updatedUser,
          unclaimedKsm: newMiningStats.unclaimedKsm,
          capacity: newMiningStats.capacity,
          hourlyRate: newMiningStats.hourlyRate,
          miningUpgradeCost: MINING_UPGRADE_COSTS[updatedUser.miningLevel as keyof typeof MINING_UPGRADE_COSTS] || null,
          storageUpgradeCost: STORAGE_UPGRADE_COSTS[updatedUser.storageLevel as keyof typeof STORAGE_UPGRADE_COSTS] || null,
        }, { headers: corsHeaders });

      } else if (type === "storage") {
        const currentLevel = user.storageLevel;
        if (currentLevel >= 6) {
          return Response.json({ error: "Storage capacity is already at maximum level 6" }, { status: 400, headers: corsHeaders });
        }

        const cost = STORAGE_UPGRADE_COSTS[currentLevel as keyof typeof STORAGE_UPGRADE_COSTS];
        if (balanceWithClaim < cost) {
          return Response.json({ error: `Insufficient KSM. Need ${cost} KSM to upgrade to Level ${currentLevel + 1}` }, { status: 400, headers: corsHeaders });
        }

        const [updatedUser] = await db.update(users)
          .set({
            ksmBalance: balanceWithClaim - cost,
            storageLevel: currentLevel + 1,
            lastClaimAt: new Date(), // Reset claim timer
          })
          .where(eq(users.telegramId, telegramId))
          .returning();

        const newMiningStats = calculateMining(updatedUser);

        return Response.json({
          user: updatedUser,
          unclaimedKsm: newMiningStats.unclaimedKsm,
          capacity: newMiningStats.capacity,
          hourlyRate: newMiningStats.hourlyRate,
          miningUpgradeCost: MINING_UPGRADE_COSTS[updatedUser.miningLevel as keyof typeof MINING_UPGRADE_COSTS] || null,
          storageUpgradeCost: STORAGE_UPGRADE_COSTS[updatedUser.storageLevel as keyof typeof STORAGE_UPGRADE_COSTS] || null,
        }, { headers: corsHeaders });
      }

      return Response.json({ error: "Invalid upgrade type" }, { status: 400, headers: corsHeaders });
    }

    // 4. POST /api/firedrop (faucet)
    if (req.method === "POST" && path.endsWith("/firedrop")) {
      const { telegramId } = await req.json();

      if (!telegramId) {
        return Response.json({ error: "Missing telegramId" }, { status: 400, headers: corsHeaders });
      }

      const [user] = await db.select().from(users).where(eq(users.telegramId, telegramId));
      if (!user) {
        return Response.json({ error: "User not found" }, { status: 404, headers: corsHeaders });
      }

      const { unclaimedKsm, capacity, hourlyRate } = calculateMining(user);

      // Add 1.5 KSM instantly as a test faucet
      const [updatedUser] = await db.update(users)
        .set({
          ksmBalance: user.ksmBalance + 1.5,
        })
        .where(eq(users.telegramId, telegramId))
        .returning();

      return Response.json({
        user: updatedUser,
        claimedAmount: 0,
        unclaimedKsm,
        capacity,
        hourlyRate,
        miningUpgradeCost: MINING_UPGRADE_COSTS[updatedUser.miningLevel as keyof typeof MINING_UPGRADE_COSTS] || null,
        storageUpgradeCost: STORAGE_UPGRADE_COSTS[updatedUser.storageLevel as keyof typeof STORAGE_UPGRADE_COSTS] || null,
        message: "Firedrop of 1.5 KSM claimed successfully!"
      }, { headers: corsHeaders });
    }

    return new Response("Not Found", { status: 404, headers: corsHeaders });
  } catch (error: any) {
    console.error("API error:", error);
    return Response.json({ error: error.message || "Internal Server Error" }, { status: 500, headers: corsHeaders });
  }
};

export const config: Config = {
  path: [
    "/api/user",
    "/api/claim",
    "/api/upgrade",
    "/api/firedrop"
  ],
};
