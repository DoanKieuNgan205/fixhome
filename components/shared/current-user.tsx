"use client"

import { createContext, useContext } from "react"

export type CurrentUser = { name: string; role?: string }

const Ctx = createContext<CurrentUser | null>(null)

export function CurrentUserProvider({ user, children }: { user: CurrentUser | null; children: React.ReactNode }) {
  return <Ctx.Provider value={user}>{children}</Ctx.Provider>
}

export function useCurrentUser() {
  return useContext(Ctx)
}