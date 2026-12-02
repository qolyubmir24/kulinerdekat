import { describe, expect, it } from "vitest";

import {
  DEFAULT_EXPLORER_STATE,
  parseExplorerParams,
  serializeExplorerParams,
} from "@/lib/explorer-url";

describe("parseExplorerParams", () => {
  it("memakai default saat URL kosong", () => {
    expect(parseExplorerParams(new URLSearchParams())).toEqual(
      DEFAULT_EXPLORER_STATE
    );
  });

  it("membaca lat/lng, radius, kategori, dan open", () => {
    const state = parseExplorerParams(
      new URLSearchParams(
        "lat=-7.8&lng=110.36&radius=2000&categories=kafe,warung&open=1"
      )
    );
    expect(state.origin).toEqual({ lat: -7.8, lng: 110.36 });
    expect(state.radius).toBe(2000);
    expect(state.categories).toEqual(["kafe", "warung"]);
    expect(state.openOnly).toBe(true);
  });

  it("mengabaikan nilai rusak dan duplikat", () => {
    const state = parseExplorerParams(
      new URLSearchParams(
        "lat=999&lng=abc&radius=123&categories=kafe,kafe,pizza&open=0"
      )
    );
    expect(state.origin).toEqual(DEFAULT_EXPLORER_STATE.origin);
    expect(state.radius).toBe(1000);
    expect(state.categories).toEqual(["kafe"]);
    expect(state.openOnly).toBe(false);
  });

  it("menjepit radius ke rentang 250–5000 m", () => {
    expect(
      parseExplorerParams(new URLSearchParams("radius=5001")).radius
    ).toBe(1000);
    expect(parseExplorerParams(new URLSearchParams("radius=250")).radius).toBe(
      250
    );
  });
});

describe("serializeExplorerParams", () => {
  it("bolak-balik dengan parse", () => {
    const state = {
      origin: { lat: -7.7956, lng: 110.3695 },
      radius: 1500,
      categories: ["kafe" as const],
      openOnly: true,
    };
    expect(parseExplorerParams(new URLSearchParams(serializeExplorerParams(state)))).toEqual(state);
  });

  it("tidak menulis parameter opsional saat default", () => {
    const query = serializeExplorerParams(DEFAULT_EXPLORER_STATE);
    expect(query).not.toContain("categories");
    expect(query).not.toContain("open=");
    expect(query).toContain("radius=1000");
  });
});
