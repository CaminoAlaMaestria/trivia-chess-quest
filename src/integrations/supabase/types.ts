export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.15"
  }
  public: {
    Tables: {
      clubs: {
        Row: {
          city: string | null
          country: string | null
          created_at: string
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          city?: string | null
          country?: string | null
          created_at?: string
          id?: string
          name: string
        }
        Update: {
          city?: string | null
          country?: string | null
          created_at?: string
          id?: string
          name?: string
        }
        Relationships: []
      }
      pack_edit_keys: {
        Row: {
          created_at: string
          key_hash: string
          pack_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          key_hash: string
          pack_id: string
        }
        Update: {
          created_at?: string
          key_hash?: string
          pack_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pack_edit_keys_pack_id_fkey"
            columns: ["pack_id"]
            isOneToOne: true
            referencedRelation: "packs"
            referencedColumns: ["id"]
          },
        ]
      }
      pack_questions: {
        Row: {
          aciertos: number
          categoria: string
          correcta: number
          created_at: string
          en_trivial: boolean
          fen: string | null
          id: string
          intentos: number
          nivel: string
          opciones: NonNullable<Json>
          orden: number
          pack_id: string
          pregunta: string
          solucion: string | null
        }
        ComputedFields: never
        Insert: {
          aciertos?: number
          categoria?: string
          correcta?: number
          created_at?: string
          en_trivial?: boolean
          fen?: string | null
          id?: string
          intentos?: number
          nivel?: string
          opciones: NonNullable<Json>
          orden?: number
          pack_id: string
          pregunta: string
          solucion?: string | null
        }
        Update: {
          aciertos?: number
          categoria?: string
          correcta?: number
          created_at?: string
          en_trivial?: boolean
          fen?: string | null
          id?: string
          intentos?: number
          nivel?: string
          opciones?: NonNullable<Json>
          orden?: number
          pack_id?: string
          pregunta?: string
          solucion?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pack_questions_pack_id_fkey"
            columns: ["pack_id"]
            isOneToOne: false
            referencedRelation: "packs"
            referencedColumns: ["id"]
          },
        ]
      }
      packs: {
        Row: {
          author_name: string | null
          background_key: string
          background_url: string | null
          club_id: string | null
          created_at: string
          description: string | null
          id: string
          lang: string
          name: string
          nivel: string
          source_type: string
        }
        ComputedFields: never
        Insert: {
          author_name?: string | null
          background_key?: string
          background_url?: string | null
          club_id?: string | null
          created_at?: string
          description?: string | null
          id?: string
          lang?: string
          name: string
          nivel?: string
          source_type?: string
        }
        Update: {
          author_name?: string | null
          background_key?: string
          background_url?: string | null
          club_id?: string | null
          created_at?: string
          description?: string | null
          id?: string
          lang?: string
          name?: string
          nivel?: string
          source_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "packs_club_id_fkey"
            columns: ["club_id"]
            isOneToOne: false
            referencedRelation: "clubs"
            referencedColumns: ["id"]
          },
        ]
      }
      ranking_individual: {
        Row: {
          animal: string
          created_at: string
          id: string
          lang: string
          nivel: string
          nombre: string
          puntos: number
          quesitos: number
          tiempo: number
        }
        ComputedFields: never
        Insert: {
          animal: string
          created_at?: string
          id?: string
          lang?: string
          nivel: string
          nombre: string
          puntos: number
          quesitos: number
          tiempo: number
        }
        Update: {
          animal?: string
          created_at?: string
          id?: string
          lang?: string
          nivel?: string
          nombre?: string
          puntos?: number
          quesitos?: number
          tiempo?: number
        }
        Relationships: []
      }
      scores: {
        Row: {
          club_id: string
          created_at: string
          id: string
          lang: string
          mode: string
          player_name: string
          points: number
        }
        ComputedFields: never
        Insert: {
          club_id: string
          created_at?: string
          id?: string
          lang?: string
          mode?: string
          player_name: string
          points: number
        }
        Update: {
          club_id?: string
          created_at?: string
          id?: string
          lang?: string
          mode?: string
          player_name?: string
          points?: number
        }
        Relationships: [
          {
            foreignKeyName: "scores_club_id_fkey"
            columns: ["club_id"]
            isOneToOne: false
            referencedRelation: "clubs"
            referencedColumns: ["id"]
          },
        ]
      }
      tournament_players: {
        Row: {
          client_id: string
          correct: number
          created_at: string
          finished: boolean
          id: string
          ms_total: number
          name: string
          points: number
          room_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          client_id: string
          correct?: number
          created_at?: string
          finished?: boolean
          id?: string
          ms_total?: number
          name: string
          points?: number
          room_id: string
          updated_at?: string
        }
        Update: {
          client_id?: string
          correct?: number
          created_at?: string
          finished?: boolean
          id?: string
          ms_total?: number
          name?: string
          points?: number
          room_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tournament_players_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "tournament_rooms"
            referencedColumns: ["id"]
          },
        ]
      }
      tournament_rooms: {
        Row: {
          club_id: string | null
          code: string
          created_at: string
          difficulty: string
          format: string
          host_name: string
          id: string
          is_public: boolean
          lang: string
          pack_id: string | null
          questions: number
          seed: number
          status: string
          time_limit: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          club_id?: string | null
          code: string
          created_at?: string
          difficulty?: string
          format?: string
          host_name: string
          id?: string
          is_public?: boolean
          lang?: string
          pack_id?: string | null
          questions?: number
          seed?: number
          status?: string
          time_limit?: number
          updated_at?: string
        }
        Update: {
          club_id?: string | null
          code?: string
          created_at?: string
          difficulty?: string
          format?: string
          host_name?: string
          id?: string
          is_public?: boolean
          lang?: string
          pack_id?: string | null
          questions?: number
          seed?: number
          status?: string
          time_limit?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tournament_rooms_club_id_fkey"
            columns: ["club_id"]
            isOneToOne: false
            referencedRelation: "clubs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tournament_rooms_pack_id_fkey"
            columns: ["pack_id"]
            isOneToOne: false
            referencedRelation: "packs"
            referencedColumns: ["id"]
          },
        ]
      }
      translations: {
        Row: {
          created_at: string
          hash: string
          lang: string
          source: string
          texto: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          hash: string
          lang: string
          source: string
          texto: string
        }
        Update: {
          created_at?: string
          hash?: string
          lang?: string
          source?: string
          texto?: string
        }
        Relationships: []
      }
      trivia_questions: {
        Row: {
          base_key: string | null
          categoria: string
          correcta: number
          created_at: string
          fen: string | null
          hidden: boolean
          id: string
          lang: string
          nivel: string
          opciones: NonNullable<Json>
          pregunta: string
          solucion: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          base_key?: string | null
          categoria: string
          correcta?: number
          created_at?: string
          fen?: string | null
          hidden?: boolean
          id?: string
          lang?: string
          nivel?: string
          opciones: NonNullable<Json>
          pregunta: string
          solucion?: string | null
          updated_at?: string
        }
        Update: {
          base_key?: string | null
          categoria?: string
          correcta?: number
          created_at?: string
          fen?: string | null
          hidden?: boolean
          id?: string
          lang?: string
          nivel?: string
          opciones?: NonNullable<Json>
          pregunta?: string
          solucion?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      apuntar_resultado: {
        Args: {
          p_animal: string
          p_club?: string
          p_lang: string
          p_nivel: string
          p_nombre: string
          p_puntos: number
          p_quesitos: number
          p_tiempo: number
        }
        Returns: undefined
      }
      clasificacion_clubes: {
        Args: Record<PropertyKey, never>
        Returns: {
          ciudad: string
          jugadores: number
          mejor: number
          nombre: string
          partidas: number
          total: number
        }[]
      }
      clasificacion_individual: {
        Args: Record<PropertyKey, never>
        Returns: {
          animal: string
          nivel: string
          nombre: string
          puntos: number
          quesitos: number
          tiempo: number
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      known_question_texts: { Args: { _texts: string[] }; Returns: string[] }
      record_pack_answer: {
        Args: { _correct: boolean; _question_id: string }
        Returns: undefined
      }
    }
    Enums: {
      app_role: "creator" | "user"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["creator", "user"],
    },
  },
} as const
