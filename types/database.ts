// Tipe database KulinerDekat.
// Sumber kebenaran DDL: supabase/migrations/*.sql (DATABASE.md §4–§6).
// File ini hasil `supabase gen types typescript` setelah `supabase start`.
// Saat ini: versi manual yang mengikuti migrasi M0 — regenerate saat DB cloud/lokal tersedia.
// Struktur jam buka ternormalisasi (DATABASE.md §4.2)
export type HoursJson = {
  raw?: string;
  rules?: Array<{ days: number[]; open: string; close: string }>;
};

export type Database = {
  public: {
    Tables: {
      categories: {
        Row: {
          slug: string;
          label: string;
          icon: string;
          color: string;
          sort_order: number;
          created_at: string;
        };
        Insert: {
          slug: string;
          label: string;
          icon?: string;
          color?: string;
          sort_order?: number;
          created_at?: string;
        };
        Update: {
          slug?: string;
          label?: string;
          icon?: string;
          color?: string;
          sort_order?: number;
          created_at?: string;
        };
      };
      places: {
        Row: {
          id: string;
          source: "overture" | "osm" | "manual";
          source_id: string;
          name: string;
          category_slug: string;
          category_raw: string | null;
          address: string | null;
          lat: number;
          lng: number;
          /** geography(Point,4326) — read-only generated */
          geom: unknown;
          phone: string | null;
          website: string | null;
          thumbnail_url: string | null;
          hours_raw: string | null;
          hours:
            | {
                raw?: string;
                rules?: Array<{
                  days: number[];
                  open: string;
                  close: string;
                }>;
              }
            | null;
          price_level: number | null;
          confidence: number | null;
          rating_avg: number;
          rating_count: number;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          source: "overture" | "osm" | "manual";
          source_id: string;
          name: string;
          category_slug: string;
          category_raw?: string | null;
          address?: string | null;
          lat: number;
          lng: number;
          phone?: string | null;
          website?: string | null;
          thumbnail_url?: string | null;
          hours_raw?: string | null;
          hours?: HoursJson | null;
          price_level?: number | null;
          confidence?: number | null;
          rating_avg?: number;
          rating_count?: number;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: Omit<
          Database["public"]["Tables"]["places"]["Insert"],
          "id" | "lat" | "lng"
        >;
      };
      profiles: {
        Row: {
          id: string;
          display_name: string;
          avatar_url: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          display_name: string;
          avatar_url?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          display_name?: string;
          avatar_url?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      favorites: {
        Row: {
          user_id: string;
          place_id: string;
          created_at: string;
        };
        Insert: {
          user_id: string;
          place_id: string;
          created_at?: string;
        };
        Update: {
          user_id?: string;
          place_id?: string;
          created_at?: string;
        };
      };
      reviews: {
        Row: {
          id: string;
          place_id: string;
          user_id: string;
          rating: number;
          body: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          place_id: string;
          user_id: string;
          rating: number;
          body?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          place_id?: string;
          user_id?: string;
          rating?: number;
          body?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      analysis_runs: {
        Row: {
          id: string;
          method: string;
          params: Record<string, unknown>;
          status: "running" | "success" | "failed";
          total_places: number | null;
          hotspot_cells: number | null;
          quiet_cells: number | null;
          clusters: number | null;
          error: string | null;
          started_at: string;
          finished_at: string | null;
        };
        Insert: {
          id?: string;
          method?: string;
          params: Record<string, unknown>;
          status?: "running" | "success" | "failed";
          total_places?: number | null;
          hotspot_cells?: number | null;
          quiet_cells?: number | null;
          clusters?: number | null;
          error?: string | null;
          started_at?: string;
          finished_at?: string | null;
        };
        Update: Omit<Database["public"]["Tables"]["analysis_runs"]["Insert"], "id">;
      };
      grid_cells: {
        Row: {
          run_id: string;
          cell_key: string;
          geom: unknown; // geometry(Polygon, 4326)
          centroid: unknown; // geography(Point, 4326)
          poi_count: number;
          dominant_category: string | null;
          density_per_km2: number;
          class: "hotspot" | "normal" | "quiet";
          cluster_id: number | null;
        };
        Insert: {
          run_id: string;
          cell_key: string;
          geom: unknown;
          centroid: unknown;
          poi_count?: number;
          dominant_category?: string | null;
          density_per_km2?: number;
          class?: "hotspot" | "normal" | "quiet";
          cluster_id?: number | null;
        };
        Update: Omit<Database["public"]["Tables"]["grid_cells"]["Insert"], "run_id" | "cell_key">;
      };
      hotspot_clusters: {
        Row: {
          run_id: string;
          cluster_id: number;
          label: string | null;
          geom: unknown; // geometry(MultiPolygon, 4326)
          centroid: unknown; // geography(Point, 4326)
          poi_count: number;
          area_km2: number;
          density_per_km2: number;
          dominant_category: string | null;
          created_at: string;
        };
        Insert: {
          run_id: string;
          cluster_id: number;
          label?: string | null;
          geom: unknown;
          centroid: unknown;
          poi_count: number;
          area_km2: number;
          density_per_km2: number;
          dominant_category?: string | null;
          created_at?: string;
        };
        Update: Omit<
          Database["public"]["Tables"]["hotspot_clusters"]["Insert"],
          "run_id" | "cluster_id"
        >;
      };
      geocode_cache: {
        Row: {
          cache_key: string;
          lat: number;
          lng: number;
          payload: Record<string, unknown>;
          created_at: string;
          expires_at: string;
        };
        Insert: {
          cache_key: string;
          lat: number;
          lng: number;
          payload: Record<string, unknown>;
          created_at?: string;
          expires_at?: string;
        };
        Update: Omit<Database["public"]["Tables"]["geocode_cache"]["Insert"], "cache_key">;
      };
      rate_limit_hits: {
        Row: {
          id: number;
          bucket: string;
          hit_at: string;
        };
        Insert: {
          id?: number;
          bucket: string;
          hit_at?: string;
        };
        Update: {
          id?: number;
          bucket?: string;
          hit_at?: string;
        };
      };
    };
  };
};
