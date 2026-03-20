import { create } from "zustand";

interface UIStore {
  expandedId: string | null;
  setExpandedId: (id: string | null) => void;
  toggleExpanded: (id: string) => void;
}

export const useUIStore = create<UIStore>((set, get) => ({
  expandedId: null,
  setExpandedId: (id) => set({ expandedId: id }),
  toggleExpanded: (id) =>
    set({ expandedId: get().expandedId === id ? null : id }),
}));
