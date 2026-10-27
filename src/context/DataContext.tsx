import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { api } from "../api";
import type { Visit, WishlistItem } from "../types";
import { useAuth } from "./AuthContext";

interface DataState {
  visits: Visit[];
  wishlist: WishlistItem[];
  loading: boolean;
  addVisit: (v: Visit) => void;
  updateVisit: (v: Visit) => void;
  removeVisit: (id: number) => Promise<void>;
  addWish: (w: WishlistItem) => void;
  removeWish: (id: number) => Promise<void>;
  reload: () => void;
}

const DataContext = createContext<DataState | null>(null);

export function DataProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [visits, setVisits] = useState<Visit[]>([]);
  const [wishlist, setWishlist] = useState<WishlistItem[]>([]);
  const [loading, setLoading] = useState(true);

  const reload = useCallback(() => {
    if (!user) return;
    setLoading(true);
    Promise.all([api.getVisits(), api.getWishlist()])
      .then(([v, w]) => {
        setVisits(v.visits);
        setWishlist(w.wishlist);
      })
      .catch(() => { /* ignore */ })
      .finally(() => setLoading(false));
  }, [user]);

  useEffect(() => {
    if (user) reload();
    else {
      setVisits([]);
      setWishlist([]);
      setLoading(false);
    }
  }, [user, reload]);

  const addVisit = (v: Visit) =>
    setVisits((prev) => [v, ...prev].sort((a, b) => b.visited_on.localeCompare(a.visited_on)));

  const updateVisit = (v: Visit) =>
    setVisits((prev) =>
      prev
        .map((x) => (x.id === v.id ? v : x))
        .sort((a, b) => b.visited_on.localeCompare(a.visited_on)),
    );

  const removeVisit = async (id: number) => {
    await api.deleteVisit(id);
    setVisits((prev) => prev.filter((v) => v.id !== id));
  };

  const addWish = (w: WishlistItem) => setWishlist((prev) => [w, ...prev]);

  const removeWish = async (id: number) => {
    await api.deleteWishlist(id);
    setWishlist((prev) => prev.filter((w) => w.id !== id));
  };

  return (
    <DataContext.Provider
      value={{ visits, wishlist, loading, addVisit, updateVisit, removeVisit, addWish, removeWish, reload }}
    >
      {children}
    </DataContext.Provider>
  );
}

export function useData() {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error("useData buiten DataProvider");
  return ctx;
}
