import { Router } from "express";
import { db } from "../db.js";
import { requireAuth, type AuthedRequest } from "../auth.js";
import { isPlusActive, type UserRow } from "../plan.js";

export const statsRouter = Router();
statsRouter.use(requireAuth);

statsRouter.get("/", (req: AuthedRequest, res) => {
  const uid = req.userId;

  const user = db.prepare("SELECT * FROM users WHERE id = ?").get(uid) as UserRow | undefined;
  const plus = user ? isPlusActive(user) : false;

  const totals = db
    .prepare(
      `SELECT
         COUNT(*) AS total_visits,
         COUNT(DISTINCT place_name) AS unique_places,
         ROUND(AVG(rating), 1) AS avg_rating
       FROM visits WHERE user_id = ?`,
    )
    .get(uid) as { total_visits: number; unique_places: number; avg_rating: number | null };

  const byCuisine = db
    .prepare(
      `SELECT COALESCE(NULLIF(cuisine,''),'Onbekend') AS cuisine, COUNT(*) AS count
       FROM visits WHERE user_id = ?
       GROUP BY cuisine ORDER BY count DESC LIMIT 8`,
    )
    .all(uid);

  const byMonth = db
    .prepare(
      `SELECT substr(visited_on,1,7) AS month, COUNT(*) AS count
       FROM visits WHERE user_id = ?
       GROUP BY month ORDER BY month ASC LIMIT 24`,
    )
    .all(uid);

  const topRated = db
    .prepare(
      `SELECT id, place_name, cuisine, rating, visited_on, address
       FROM visits WHERE user_id = ? AND rating IS NOT NULL
       ORDER BY rating DESC, visited_on DESC LIMIT 5`,
    )
    .all(uid);

  const favoriteCuisine =
    (byCuisine[0] as { cuisine: string } | undefined)?.cuisine ?? null;

  res.json({
    plus,
    totals: {
      totalVisits: totals.total_visits,
      uniquePlaces: totals.unique_places,
      avgRating: totals.avg_rating,
      favoriteCuisine,
    },
    // Geavanceerde inzichten zijn een Plus-functie.
    byCuisine: plus ? byCuisine : [],
    byMonth: plus ? byMonth : [],
    topRated: plus ? topRated : [],
  });
});
