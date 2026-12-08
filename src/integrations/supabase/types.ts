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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      campaign_items: {
        Row: {
          campaign_id: string
          created_at: string
          id: string
          name: string
          player_id: string | null
        }
        ComputedFields: never
        Insert: {
          campaign_id: string
          created_at?: string
          id?: string
          name: string
          player_id?: string | null
        }
        Update: {
          campaign_id?: string
          created_at?: string
          id?: string
          name?: string
          player_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "campaign_items_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "campaign_items_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "campaign_players"
            referencedColumns: ["id"]
          },
        ]
      }
      campaign_players: {
        Row: {
          backstory: string
          campaign_id: string
          character_id: string
          character_name: string
          clan: string | null
          class_id: string
          hp: number
          id: string
          joined_at: string
          mana: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          backstory?: string
          campaign_id: string
          character_id: string
          character_name: string
          clan?: string | null
          class_id: string
          hp: number
          id?: string
          joined_at?: string
          mana: number
          user_id: string
        }
        Update: {
          backstory?: string
          campaign_id?: string
          character_id?: string
          character_name?: string
          clan?: string | null
          class_id?: string
          hp?: number
          id?: string
          joined_at?: string
          mana?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "campaign_players_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "campaign_players_character_id_fkey"
            columns: ["character_id"]
            isOneToOne: false
            referencedRelation: "characters"
            referencedColumns: ["id"]
          },
        ]
      }
      campaigns: {
        Row: {
          code: string
          created_at: string
          id: string
          map_x: number
          map_y: number
          master_id: string
          name: string
          scene: string
          status: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          id?: string
          map_x?: number
          map_y?: number
          master_id: string
          name: string
          scene?: string
          status?: string
        }
        Update: {
          code?: string
          created_at?: string
          id?: string
          map_x?: number
          map_y?: number
          master_id?: string
          name?: string
          scene?: string
          status?: string
        }
        Relationships: []
      }
      characters: {
        Row: {
          agilidade: number | null
          clan: string | null
          class_id: string
          coins: number
          created_at: string
          defesa: number | null
          forca: number | null
          hp: number
          id: string
          mana: number
          name: string
          percepcao: number | null
          pericia: number | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          agilidade?: number | null
          clan?: string | null
          class_id: string
          coins?: number
          created_at?: string
          defesa?: number | null
          forca?: number | null
          hp: number
          id?: string
          mana: number
          name: string
          percepcao?: number | null
          pericia?: number | null
          user_id: string
        }
        Update: {
          agilidade?: number | null
          clan?: string | null
          class_id?: string
          coins?: number
          created_at?: string
          defesa?: number | null
          forca?: number | null
          hp?: number
          id?: string
          mana?: number
          name?: string
          percepcao?: number | null
          pericia?: number | null
          user_id?: string
        }
        Relationships: []
      }
      dice_rolls: {
        Row: {
          campaign_id: string
          created_at: string
          dice: number
          id: string
          results: number[]
          roller_name: string
          sides: number
          total: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          campaign_id: string
          created_at?: string
          dice: number
          id?: string
          results: number[]
          roller_name: string
          sides: number
          total: number
          user_id: string
        }
        Update: {
          campaign_id?: string
          created_at?: string
          dice?: number
          id?: string
          results?: number[]
          roller_name?: string
          sides?: number
          total?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "dice_rolls_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      guest_sessions: {
        Row: {
          created_at: string
          expires_at: string
          id: string
          rate_key: string
          token_hash: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at?: string
          id?: string
          rate_key: string
          token_hash: string
        }
        Update: {
          created_at?: string
          expires_at?: string
          id?: string
          rate_key?: string
          token_hash?: string
        }
        Relationships: []
      }
      master_notes: {
        Row: {
          body: string
          campaign_id: string
          player_id: string
          shared: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          body?: string
          campaign_id: string
          player_id: string
          shared?: boolean
          updated_at?: string
        }
        Update: {
          body?: string
          campaign_id?: string
          player_id?: string
          shared?: boolean
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "master_notes_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "master_notes_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: true
            referencedRelation: "campaign_players"
            referencedColumns: ["id"]
          },
        ]
      }
      room_join_attempts: {
        Row: {
          attempted_at: string
          attempts: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          attempted_at?: string
          attempts?: number
          user_id: string
        }
        Update: {
          attempted_at?: string
          attempts?: number
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      add_item: {
        Args: { p_campaign: string; p_name: string }
        Returns: string
      }
      adjust_vitals: {
        Args: { p_delta: number; p_player: string; p_stat: string }
        Returns: number
      }
      attribute_penalty: {
        Args: { p_attr: string; p_class: string }
        Returns: number
      }
      create_campaign: { Args: { p_name: string }; Returns: string }
      create_character: {
        Args: { p_class: string; p_name: string }
        Returns: string
      }
      create_character_with_clan: {
        Args: { p_clan: string; p_class: string; p_name: string }
        Returns: string
      }
      create_guest_session: {
        Args: { p_hash: string; p_rate_key: string }
        Returns: string
      }
      delete_campaign: { Args: { p_id: string }; Returns: undefined }
      delete_character: { Args: { p_id: string }; Returns: undefined }
      delete_item: { Args: { p_item: string }; Returns: undefined }
      give_item: {
        Args: { p_item: string; p_player: string }
        Returns: undefined
      }
      guest_action: {
        Args: { p_action: string; p_data?: Json; p_hash: string }
        Returns: Json
      }
      join_campaign: {
        Args: { p_character: string; p_code: string }
        Returns: Json
      }
      leave_campaign: { Args: { p_campaign: string }; Returns: undefined }
      move_party: {
        Args: { p_campaign: string; p_x: number; p_y: number }
        Returns: undefined
      }
      my_campaign_ids: { Args: Record<PropertyKey, never>; Returns: string[] }
      roll_attribute: {
        Args: { p_attr: string; p_character: string }
        Returns: Json
      }
      roll_dice: {
        Args: { p_campaign: string; p_dice: number; p_sides: number }
        Returns: Json
      }
      room_state: { Args: { p_campaign: string }; Returns: Json }
      set_backstory: {
        Args: { p_campaign: string; p_text: string }
        Returns: undefined
      }
      set_master_note: {
        Args: { p_player: string; p_shared: boolean; p_text: string }
        Returns: undefined
      }
      set_scene: {
        Args: { p_campaign: string; p_text: string }
        Returns: undefined
      }
      start_game: {
        Args: { p_campaign: string; p_playing: boolean }
        Returns: undefined
      }
    }
    Enums: {
      [_ in never]: never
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
    Enums: {},
  },
} as const
