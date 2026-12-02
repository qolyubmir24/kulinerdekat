import { afterEach, describe, expect, it, vi } from "vitest";

import type { getSupabaseAdminClient } from "@/lib/supabase/admin";
import {
  areaName,
  createGeocoder,
  loadClusterAddress,
} from "@/scripts/lib/cluster-geocode";

const userAgent = "KulinerDekat/1.0 (https://example.test)";
const address = {
  kelurahan: "Sosromenduran",
  kecamatan: "Gedongtengen",
  kota: "Yogyakarta",
};

afterEach(() => vi.unstubAllGlobals());

describe("label kawasan klaster", () => {
  it("memilih kelurahan, kemudian kecamatan atau kota", () => {
    expect(areaName(address)).toBe("Kawasan Sosromenduran");
    expect(areaName({ ...address, kelurahan: null })).toBe(
      "Kawasan Gedongtengen",
    );
    expect(
      areaName({ kelurahan: null, kecamatan: null, kota: null }),
    ).toBeNull();
  });

  it("mengirim parameter reverse geocode tingkat kawasan ke penyedia yang dikonfigurasi", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      Response.json({
        address: {
          suburb: "Sosromenduran",
          city_district: "Gedongtengen",
          city: "Yogyakarta",
        },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);
    const geocoder = createGeocoder(
      "https://example.test/nominatim",
      userAgent,
    );
    expect(await geocoder.lookup("-7.7956", "110.3695")).toEqual(address);
    const [url, options] = fetchMock.mock.calls[0];
    expect(url.pathname).toBe("/nominatim/reverse");
    expect(url.searchParams.get("zoom")).toBe("14");
    expect(url.searchParams.get("lon")).toBe("110.3695");
    expect(options.headers["User-Agent"]).toBe(userAgent);
  });

  it("menghentikan batch saat penyedia mengembalikan 429", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(new Response(null, { status: 429 }));
    vi.stubGlobal("fetch", fetchMock);
    const geocoder = createGeocoder("https://example.test", userAgent);
    await expect(geocoder.lookup("-7.7956", "110.3695")).rejects.toThrow("429");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("memakai cache yang masih aktif tanpa menghubungi penyedia", async () => {
    const geocoder = createGeocoder("https://example.test", userAgent);
    const lookup = vi.spyOn(geocoder, "lookup");
    const eq = vi.fn().mockReturnValue({
      gt: vi.fn().mockReturnValue({
        maybeSingle: vi
          .fn()
          .mockResolvedValue({ data: { payload: address }, error: null }),
      }),
    });
    const supabase = {
      from: vi
        .fn()
        .mockReturnValue({ select: vi.fn().mockReturnValue({ eq }) }),
    } as unknown as ReturnType<typeof getSupabaseAdminClient>;
    await expect(
      loadClusterAddress(
        supabase,
        geocoder,
        { lat: -7.79564, lng: 110.36952 },
        true,
      ),
    ).resolves.toEqual({ address, cached: true });
    expect(eq).toHaveBeenCalledWith(
      "cache_key",
      "cluster-label:v1:https://example.test/reverse:-7.7956,110.3695",
    );
    expect(lookup).not.toHaveBeenCalled();
  });
});
