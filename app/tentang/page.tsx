import { ArrowRight, Grid2X2, MapPin } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { SiteHeader } from "@/components/ui/SiteHeader";
import { ANALYSIS_PARAMS, BBOX } from "@/lib/config";
import { formatNumber } from "@/lib/geo/format";

export const metadata: Metadata = {
  title: "Tentang metode",
  description:
    "Metode analisis hotspot kuliner, wilayah studi, dan sumber data KulinerDekat.",
};

const analysis = ANALYSIS_PARAMS;
const coordinate = new Intl.NumberFormat("id-ID", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const textLink =
  "inline-flex min-h-11 items-center rounded-sm font-semibold text-primary-700 underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-primary-500";
const sources = [
  {
    name: "Overture Maps Foundation",
    url: "https://docs.overturemaps.org/attribution/#places",
    description:
      "Sumber utama titik tempat makan dari tema Places, dengan ambang keyakinan minimal 0,5. Lisensi dan atribusi berbeda per penyedia dalam dataset.",
  },
  {
    name: "© OpenStreetMap contributors",
    url: "https://www.openstreetmap.org/copyright",
    description:
      "Data pelengkap dari Overpass dan nama kawasan dari Nominatim. Data OpenStreetMap tersedia dengan lisensi ODbL.",
  },
  {
    name: "© CARTO",
    url: "https://carto.com/attribution/",
    description:
      "Penyedia peta dasar Positron berbasis OpenStreetMap. Kredit penyedia tile aktif tampil langsung di peta.",
  },
];

export default function AboutPage() {
  return (
    <div className="min-h-dvh bg-bg">
      <SiteHeader current="/tentang" />
      <main>
        <header className="border-b border-border bg-primary-50">
          <div className="mx-auto max-w-6xl px-4 py-9 sm:px-8 sm:py-12">
            <h1 className="font-display text-primary-700 max-w-3xl text-3xl font-bold tracking-tight sm:text-5xl">
              Cara kami memetakan hotspot kuliner
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-muted sm:text-lg">
              KulinerDekat memakai koordinat tempat makan di wilayah studi
              Yogyakarta untuk memperlihatkan persebaran dan kawasan dengan
              konsentrasi tempat makan tinggi.
            </p>
            <Link
              href="/hotspot"
              className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-md border border-primary-700 px-3 text-sm font-semibold text-primary-700 hover:bg-primary-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500"
            >
              Buka peta hotspot <ArrowRight aria-hidden="true" size={16} />
            </Link>
          </div>
        </header>

        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-8 sm:px-8 lg:grid-cols-[minmax(0,1fr)_19rem] lg:gap-12 lg:py-10">
          <section aria-labelledby="metode" className="min-w-0">
            <h2 id="metode" className="text-2xl font-bold tracking-tight">
              Metode analisis
            </h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <article className="rounded-lg border border-border p-4">
                <Grid2X2
                  aria-hidden="true"
                  size={20}
                  className="text-primary-700"
                />
                <h3 className="mt-2 text-base font-bold">Grid kepadatan</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">
                  Setiap tempat makan dihitung sekali dalam sel persegi{" "}
                  {formatNumber(analysis.CELL_SIZE_M)} m ×{" "}
                  {formatNumber(analysis.CELL_SIZE_M)} m. Ambang dihitung dari
                  seluruh sel, termasuk sel kosong.
                </p>
                <p className="mt-2 text-sm leading-relaxed text-muted">
                  Sel menjadi hotspot saat jumlahnya mencapai P90 dan minimal{" "}
                  {analysis.HOTSPOT_MIN_POI} tempat. Dari sel lainnya, yang
                  jumlahnya ≤ P25 masuk kelas sepi.
                </p>
              </article>
              <article className="rounded-lg border border-border p-4">
                <MapPin
                  aria-hidden="true"
                  size={20}
                  className="text-primary-700"
                />
                <h3 className="mt-2 text-base font-bold">Klaster DBSCAN</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">
                  Titik inti punya minimal {analysis.MINPOINTS} titik dalam
                  radius {formatNumber(analysis.EPS_M)} m, termasuk dirinya
                  sendiri. DBSCAN menghubungkan titik inti yang berdekatan dan
                  memasukkan titik di tepinya.
                </p>
                <p className="mt-2 text-sm leading-relaxed text-muted">
                  Klaster dengan minimal {analysis.HOTSPOT_CLUSTER_MIN_POI}{" "}
                  tempat tampil sebagai hotspot. Garis batasnya mengikuti
                  selubung cembung (<em>convex hull</em>) titik anggota.
                </p>
              </article>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-muted">
              P90 dan P25 adalah ambang persentil berdasarkan jumlah tempat di
              tiap sel. Legenda memakai P10, P25, P75, dan P90 untuk membentuk
              lima tingkat warna. Arahkan kursor atau ketuk sel untuk membaca
              jumlah tempat dan statusnya.
            </p>
            <a
              href="https://postgis.net/docs/ST_ClusterDBSCAN.html"
              className={textLink}
            >
              Dokumentasi DBSCAN di PostGIS
            </a>
            <h2 className="mt-5 text-xl font-bold">Cara membaca hasil</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              Kepadatan menunjukkan jumlah tempat makan yang tercatat. Jumlah
              pengunjung dan keramaian langsung berada di luar pengukuran ini.
              Kelengkapan data bisa berbeda antarwilayah, dan batas klaster
              dapat berubah jika data atau parameter berubah.
            </p>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              Peta memakai hasil analisis terakhir yang sukses. Waktu
              perhitungan tersedia di halaman Hotspot dalam WIB.
            </p>
            <a
              href="https://github.com/qolyubmir24/kulinerdekat#perintah"
              className={textLink}
            >
              Sumber kode dan cara menjalankan proyek
            </a>
          </section>

          <aside
            aria-labelledby="wilayah"
            className="self-start rounded-lg border border-border bg-surface p-4 sm:p-5"
          >
            <h2 id="wilayah" className="text-lg font-bold">
              Wilayah studi
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-muted">
              Kotak koordinat yang mencakup Yogyakarta dan sekitarnya.
            </p>
            <dl className="mt-3 divide-y divide-border text-sm">
              <div className="py-2">
                <dt className="text-muted">Lintang</dt>
                <dd className="mt-0.5 font-semibold tabular-nums">
                  {coordinate.format(Math.abs(BBOX.minLat))}° LS –{" "}
                  {coordinate.format(Math.abs(BBOX.maxLat))}° LS
                </dd>
              </div>
              <div className="py-2">
                <dt className="text-muted">Bujur</dt>
                <dd className="mt-0.5 font-semibold tabular-nums">
                  {coordinate.format(BBOX.minLng)}° BT –{" "}
                  {coordinate.format(BBOX.maxLng)}° BT
                </dd>
              </div>
              <div className="py-2">
                <dt className="text-muted">Proyeksi analisis</dt>
                <dd className="mt-0.5 font-semibold">
                  UTM zona 49S (EPSG:32749)
                </dd>
              </div>
            </dl>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              Proyeksi ini membuat jarak dan ukuran grid dapat dihitung dalam
              meter.
            </p>
          </aside>

          <section
            aria-labelledby="sumber"
            className="border-t border-border pt-6 lg:col-span-2"
          >
            <h2 id="sumber" className="text-2xl font-bold tracking-tight">
              Sumber data dan atribusi
            </h2>
            <ul className="mt-3 grid gap-3 sm:grid-cols-3">
              {sources.map(({ name, url, description }) => (
                <li
                  key={name}
                  className="rounded-md border border-border px-4 pb-3"
                >
                  <a href={url} className={textLink}>
                    {name}
                  </a>
                  <p className="text-sm leading-relaxed text-muted">
                    {description}
                  </p>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </main>
    </div>
  );
}
