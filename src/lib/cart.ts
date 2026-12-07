"use client";

import { useSyncExternalStore } from "react";

const KEY = "mf-cart";
type Cart = Record<string, number>;
let cart: Cart = {};
let loaded = false;
const listeners = new Set<() => void>();

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    cart = JSON.parse(localStorage.getItem(KEY) ?? "{}") as Cart;
  } catch {
    cart = {};
  }
}
function save() {
  localStorage.setItem(KEY, JSON.stringify(cart));
  listeners.forEach((l) => l());
}

export const cartActions = {
  add(id: string) {
    load();
    cart = { ...cart, [id]: (cart[id] ?? 0) + 1 };
    save();
  },
  remove(id: string) {
    load();
    const next = { ...cart };
    delete next[id];
    cart = next;
    save();
  },
  setQty(id: string, qty: number) {
    load();
    cart = qty <= 0 ? Object.fromEntries(Object.entries(cart).filter(([k]) => k !== id)) : { ...cart, [id]: qty };
    save();
  },
  clear() {
    cart = {};
    save();
  },
};

const EMPTY: Cart = {};
export function useCart() {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => {
      load();
      return cart;
    },
    () => EMPTY,
  );
}
