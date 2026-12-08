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
      app_opens: {
        Row: {
          created_at: string
          first_open_at: string
          last_open_at: string
          opens: number
          total_seconds: number
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          first_open_at?: string
          last_open_at?: string
          opens?: number
          total_seconds?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          first_open_at?: string
          last_open_at?: string
          opens?: number
          total_seconds?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      bet_legs: {
        Row: {
          away_team: string | null
          bet_id: string
          competition: string | null
          created_at: string
          event_name: string | null
          event_start: string | null
          home_team: string | null
          id: string
          line: number | null
          market_type: string
          odds: number | null
          selection: string
          settlement_note: string | null
          sport: string | null
          status: string
        }
        Insert: {
          away_team?: string | null
          bet_id: string
          competition?: string | null
          created_at?: string
          event_name?: string | null
          event_start?: string | null
          home_team?: string | null
          id?: string
          line?: number | null
          market_type?: string
          odds?: number | null
          selection: string
          settlement_note?: string | null
          sport?: string | null
          status?: string
        }
        Update: {
          away_team?: string | null
          bet_id?: string
          competition?: string | null
          created_at?: string
          event_name?: string | null
          event_start?: string | null
          home_team?: string | null
          id?: string
          line?: number | null
          market_type?: string
          odds?: number | null
          selection?: string
          settlement_note?: string | null
          sport?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "bet_legs_bet_id_fkey"
            columns: ["bet_id"]
            isOneToOne: false
            referencedRelation: "bets"
            referencedColumns: ["id"]
          },
        ]
      }
      bet_reactions: {
        Row: {
          bet_id: string
          created_at: string
          emoji: string
          id: string
          user_id: string
        }
        Insert: {
          bet_id: string
          created_at?: string
          emoji: string
          id?: string
          user_id: string
        }
        Update: {
          bet_id?: string
          created_at?: string
          emoji?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "bet_reactions_bet_id_fkey"
            columns: ["bet_id"]
            isOneToOne: false
            referencedRelation: "bets"
            referencedColumns: ["id"]
          },
        ]
      }
      bet_beggar_locks: {
        Row: {
          amount: number
          created_at: string
          released_at: string | null
          user_id: string
        }
        Insert: {
          amount: number
          created_at?: string
          released_at?: string | null
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          released_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      bet_beggar_tasks: {
        Row: {
          challenge: string | null
          created_at: string
          created_by: string | null
          for_month: string | null
          id: string
          photo_path: string | null
          revealed_at: string | null
          submitted_at: string | null
          unlock_amount: number | null
          user_id: string
        }
        Insert: {
          challenge?: string | null
          created_at?: string
          created_by?: string | null
          for_month?: string | null
          id?: string
          photo_path?: string | null
          revealed_at?: string | null
          submitted_at?: string | null
          unlock_amount?: number | null
          user_id: string
        }
        Update: {
          challenge?: string | null
          created_at?: string
          created_by?: string | null
          for_month?: string | null
          id?: string
          photo_path?: string | null
          revealed_at?: string | null
          submitted_at?: string | null
          unlock_amount?: number | null
          user_id?: string
        }
        Relationships: []
      }
      bets: {
        Row: {
          actual_return: number | null
          auto_attempts: number
          away_team: string | null
          bet_type: string
          competition: string | null
          created_at: string
          event_name: string | null
          event_start: string | null
          home_team: string | null
          id: string
          is_bonus: boolean
          line: number | null
          market_type: string
          needs_admin: boolean
          odds: number
          placed_at: string
          potential_return: number | null
          selection: string
          settled_at: string | null
          settled_by: string | null
          settlement_note: string | null
          settlement_source: string | null
          slip_path: string | null
          sport: string | null
          stake: number
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          actual_return?: number | null
          auto_attempts?: number
          away_team?: string | null
          bet_type?: string
          competition?: string | null
          created_at?: string
          event_name?: string | null
          event_start?: string | null
          home_team?: string | null
          id?: string
          is_bonus?: boolean
          line?: number | null
          market_type?: string
          needs_admin?: boolean
          odds: number
          placed_at?: string
          potential_return?: number | null
          selection: string
          settled_at?: string | null
          settled_by?: string | null
          settlement_note?: string | null
          settlement_source?: string | null
          slip_path?: string | null
          sport?: string | null
          stake: number
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          actual_return?: number | null
          auto_attempts?: number
          away_team?: string | null
          bet_type?: string
          competition?: string | null
          created_at?: string
          event_name?: string | null
          event_start?: string | null
          home_team?: string | null
          id?: string
          is_bonus?: boolean
          line?: number | null
          market_type?: string
          needs_admin?: boolean
          odds?: number
          placed_at?: string
          potential_return?: number | null
          selection?: string
          settled_at?: string | null
          settled_by?: string | null
          settlement_note?: string | null
          settlement_source?: string | null
          slip_path?: string | null
          sport?: string | null
          stake?: number
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      bonus_credits: {
        Row: {
          amount: number
          created_at: string
          expires_at: string
          granted_by: string | null
          id: string
          note: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          amount: number
          created_at?: string
          expires_at?: string
          granted_by?: string | null
          id?: string
          note?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          expires_at?: string
          granted_by?: string | null
          id?: string
          note?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      chat_messages: {
        Row: {
          bet_id: string | null
          body: string | null
          created_at: string
          id: string
          image_url: string | null
          user_id: string
        }
        Insert: {
          bet_id?: string | null
          body?: string | null
          created_at?: string
          id?: string
          image_url?: string | null
          user_id: string
        }
        Update: {
          bet_id?: string | null
          body?: string | null
          created_at?: string
          id?: string
          image_url?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_messages_bet_id_fkey"
            columns: ["bet_id"]
            isOneToOne: false
            referencedRelation: "bets"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_reactions: {
        Row: {
          created_at: string
          emoji: string
          id: string
          message_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          emoji: string
          id?: string
          message_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          emoji?: string
          id?: string
          message_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_reactions_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "chat_messages"
            referencedColumns: ["id"]
          },
        ]
      }
      club_members: {
        Row: {
          created_at: string
          display_name: string
          member_key: string
          team: string
        }
        Insert: {
          created_at?: string
          display_name: string
          member_key: string
          team: string
        }
        Update: {
          created_at?: string
          display_name?: string
          member_key?: string
          team?: string
        }
        Relationships: []
      }
      club_payments: {
        Row: {
          amount: number
          created_at: string
          id: string
          note: string | null
          paid_on: string
          recorded_by: string | null
          user_id: string
        }
        Insert: {
          amount: number
          created_at?: string
          id?: string
          note?: string | null
          paid_on?: string
          recorded_by?: string | null
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          note?: string | null
          paid_on?: string
          recorded_by?: string | null
          user_id?: string
        }
        Relationships: []
      }
      club_penalties: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          is_super: boolean
          member_key: string
          occurred_on: string
          reason: string | null
          season_year: number
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          is_super?: boolean
          member_key: string
          occurred_on?: string
          reason?: string | null
          season_year?: number
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          is_super?: boolean
          member_key?: string
          occurred_on?: string
          reason?: string | null
          season_year?: number
        }
        Relationships: [
          {
            foreignKeyName: "club_penalties_member_key_fkey"
            columns: ["member_key"]
            isOneToOne: false
            referencedRelation: "club_members"
            referencedColumns: ["member_key"]
          },
        ]
      }
      club_settings: {
        Row: {
          id: boolean
          ladbrokes_url: string
          monthly_allowance: number
          updated_at: string
        }
        Insert: {
          id?: boolean
          ladbrokes_url?: string
          monthly_allowance?: number
          updated_at?: string
        }
        Update: {
          id?: boolean
          ladbrokes_url?: string
          monthly_allowance?: number
          updated_at?: string
        }
        Relationships: []
      }
      historical_seasons: {
        Row: {
          bets_count: number
          created_at: string
          id: string
          member_name: string
          notes: string | null
          season_year: number
          total_returned: number
          total_staked: number
          user_id: string | null
          wins: number
        }
        Insert: {
          bets_count?: number
          created_at?: string
          id?: string
          member_name: string
          notes?: string | null
          season_year: number
          total_returned?: number
          total_staked?: number
          user_id?: string | null
          wins?: number
        }
        Update: {
          bets_count?: number
          created_at?: string
          id?: string
          member_name?: string
          notes?: string | null
          season_year?: number
          total_returned?: number
          total_staked?: number
          user_id?: string | null
          wins?: number
        }
        Relationships: []
      }
      monthly_champions: {
        Row: {
          id: string
          member_key: string | null
          month: number
          percentage: number | null
          season_year: number
        }
        Insert: {
          id?: string
          member_key?: string | null
          month: number
          percentage?: number | null
          season_year: number
        }
        Update: {
          id?: string
          member_key?: string | null
          month?: number
          percentage?: number | null
          season_year?: number
        }
        Relationships: [
          {
            foreignKeyName: "monthly_champions_member_key_fkey"
            columns: ["member_key"]
            isOneToOne: false
            referencedRelation: "club_members"
            referencedColumns: ["member_key"]
          },
        ]
      }
      notification_preferences: {
        Row: {
          bet_placed: boolean
          bet_won: boolean
          club_updates: boolean
          monthly_reminders: boolean
          updated_at: string
          user_id: string
        }
        Insert: {
          bet_placed?: boolean
          bet_won?: boolean
          club_updates?: boolean
          monthly_reminders?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          bet_placed?: boolean
          bet_won?: boolean
          club_updates?: boolean
          monthly_reminders?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      notifications: {
        Row: {
          body: string | null
          created_at: string
          id: string
          kind: string
          read_at: string | null
          title: string
          user_id: string
        }
        Insert: {
          body?: string | null
          created_at?: string
          id?: string
          kind?: string
          read_at?: string | null
          title: string
          user_id: string
        }
        Update: {
          body?: string | null
          created_at?: string
          id?: string
          kind?: string
          read_at?: string | null
          title?: string
          user_id?: string
        }
        Relationships: []
      }
      overall_totals: {
        Row: {
          member_key: string
          total_bet: number
          total_won: number
        }
        Insert: {
          member_key: string
          total_bet?: number
          total_won?: number
        }
        Update: {
          member_key?: string
          total_bet?: number
          total_won?: number
        }
        Relationships: [
          {
            foreignKeyName: "overall_totals_member_key_fkey"
            columns: ["member_key"]
            isOneToOne: true
            referencedRelation: "club_members"
            referencedColumns: ["member_key"]
          },
        ]
      }
      overall_winnings: {
        Row: {
          amount: number | null
          id: string
          member_key: string
          season_label: string
          season_order: number
        }
        Insert: {
          amount?: number | null
          id?: string
          member_key: string
          season_label: string
          season_order: number
        }
        Update: {
          amount?: number | null
          id?: string
          member_key?: string
          season_label?: string
          season_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "overall_winnings_member_key_fkey"
            columns: ["member_key"]
            isOneToOne: false
            referencedRelation: "club_members"
            referencedColumns: ["member_key"]
          },
        ]
      }
      penalty_stewards: {
        Row: {
          created_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          display_name: string
          id: string
          joined_at: string
          member_key: string | null
          team: string | null
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          display_name: string
          id: string
          joined_at?: string
          member_key?: string | null
          team?: string | null
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          display_name?: string
          id?: string
          joined_at?: string
          member_key?: string | null
          team?: string | null
        }
        Relationships: []
      }
      push_subscriptions: {
        Row: {
          auth: string
          created_at: string
          endpoint: string
          id: string
          p256dh: string
          updated_at: string
          user_agent: string | null
          user_id: string
        }
        Insert: {
          auth: string
          created_at?: string
          endpoint: string
          id?: string
          p256dh: string
          updated_at?: string
          user_agent?: string | null
          user_id: string
        }
        Update: {
          auth?: string
          created_at?: string
          endpoint?: string
          id?: string
          p256dh?: string
          updated_at?: string
          user_agent?: string | null
          user_id?: string
        }
        Relationships: []
      }
      season_honours: {
        Row: {
          best_individual_member: string | null
          best_individual_pct: number | null
          biggest_win_amount: number | null
          biggest_win_member: string | null
          created_at: string
          hall_of_shame_member: string | null
          hall_of_shame_pct: number | null
          id: string
          losers: Json
          losing_pct: number | null
          losing_team: string | null
          most_awards_count: number | null
          most_awards_member: string | null
          most_penalties_count: number | null
          most_penalties_member: string | null
          season_label: string
          season_order: number
          shirt_note: string | null
          shirt_trophy_count: number | null
          shirt_trophy_member: string | null
          total_club_pct: number | null
          total_penalties: number | null
          winners: Json
          winning_pct: number | null
          winning_team: string | null
        }
        Insert: {
          best_individual_member?: string | null
          best_individual_pct?: number | null
          biggest_win_amount?: number | null
          biggest_win_member?: string | null
          created_at?: string
          hall_of_shame_member?: string | null
          hall_of_shame_pct?: number | null
          id?: string
          losers?: Json
          losing_pct?: number | null
          losing_team?: string | null
          most_awards_count?: number | null
          most_awards_member?: string | null
          most_penalties_count?: number | null
          most_penalties_member?: string | null
          season_label: string
          season_order: number
          shirt_note?: string | null
          shirt_trophy_count?: number | null
          shirt_trophy_member?: string | null
          total_club_pct?: number | null
          total_penalties?: number | null
          winners?: Json
          winning_pct?: number | null
          winning_team?: string | null
        }
        Update: {
          best_individual_member?: string | null
          best_individual_pct?: number | null
          biggest_win_amount?: number | null
          biggest_win_member?: string | null
          created_at?: string
          hall_of_shame_member?: string | null
          hall_of_shame_pct?: number | null
          id?: string
          losers?: Json
          losing_pct?: number | null
          losing_team?: string | null
          most_awards_count?: number | null
          most_awards_member?: string | null
          most_penalties_count?: number | null
          most_penalties_member?: string | null
          season_label?: string
          season_order?: number
          shirt_note?: string | null
          shirt_trophy_count?: number | null
          shirt_trophy_member?: string | null
          total_club_pct?: number | null
          total_penalties?: number | null
          winners?: Json
          winning_pct?: number | null
          winning_team?: string | null
        }
        Relationships: []
      }
      season_ladder_members: {
        Row: {
          created_at: string
          id: string
          member_name: string
          member_pct: number | null
          sort_order: number
          team_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          member_name: string
          member_pct?: number | null
          sort_order?: number
          team_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          member_name?: string
          member_pct?: number | null
          sort_order?: number
          team_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "season_ladder_members_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "season_ladder_teams"
            referencedColumns: ["id"]
          },
        ]
      }
      season_ladder_teams: {
        Row: {
          created_at: string
          id: string
          position: number
          season_label: string
          season_order: number
          team_name: string
          team_pct: number | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          position: number
          season_label: string
          season_order: number
          team_name: string
          team_pct?: number | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          position?: number
          season_label?: string
          season_order?: number
          team_name?: string
          team_pct?: number | null
          updated_at?: string
        }
        Relationships: []
      }
      season_totals: {
        Row: {
          id: string
          member_key: string
          monthly_champ_wins: number
          season_year: number
          total_staked: number
          total_won: number
        }
        Insert: {
          id?: string
          member_key: string
          monthly_champ_wins?: number
          season_year: number
          total_staked?: number
          total_won?: number
        }
        Update: {
          id?: string
          member_key?: string
          monthly_champ_wins?: number
          season_year?: number
          total_staked?: number
          total_won?: number
        }
        Relationships: [
          {
            foreignKeyName: "season_totals_member_key_fkey"
            columns: ["member_key"]
            isOneToOne: false
            referencedRelation: "club_members"
            referencedColumns: ["member_key"]
          },
        ]
      }
      side_bet_games: {
        Row: {
          category: string
          created_at: string
          detail: string | null
          id: string
          notes: string | null
          season_label: string
          season_order: number
          title: string
        }
        Insert: {
          category?: string
          created_at?: string
          detail?: string | null
          id?: string
          notes?: string | null
          season_label: string
          season_order: number
          title: string
        }
        Update: {
          category?: string
          created_at?: string
          detail?: string | null
          id?: string
          notes?: string | null
          season_label?: string
          season_order?: number
          title?: string
        }
        Relationships: []
      }
      side_bet_results: {
        Row: {
          created_at: string
          game_id: string
          id: string
          member_name: string
          placing_label: string | null
          score: number | null
          selection: string | null
          sort_order: number
        }
        Insert: {
          created_at?: string
          game_id: string
          id?: string
          member_name: string
          placing_label?: string | null
          score?: number | null
          selection?: string | null
          sort_order?: number
        }
        Update: {
          created_at?: string
          game_id?: string
          id?: string
          member_name?: string
          placing_label?: string | null
          score?: number | null
          selection?: string | null
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "side_bet_results_game_id_fkey"
            columns: ["game_id"]
            isOneToOne: false
            referencedRelation: "side_bet_games"
            referencedColumns: ["id"]
          },
        ]
      }
      spend_adjustments: {
        Row: {
          amount: number
          created_at: string
          created_by: string | null
          id: string
          note: string | null
          season_year: number
          updated_at: string
          user_id: string
        }
        Insert: {
          amount?: number
          created_at?: string
          created_by?: string | null
          id?: string
          note?: string | null
          season_year: number
          updated_at?: string
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          created_by?: string | null
          id?: string
          note?: string | null
          season_year?: number
          updated_at?: string
          user_id?: string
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
      weekly_writeups: {
        Row: {
          author_id: string | null
          body: string
          created_at: string
          id: string
          title: string
          updated_at: string
          week_of: string
        }
        Insert: {
          author_id?: string | null
          body: string
          created_at?: string
          id?: string
          title: string
          updated_at?: string
          week_of?: string
        }
        Update: {
          author_id?: string | null
          body?: string
          created_at?: string
          id?: string
          title?: string
          updated_at?: string
          week_of?: string
        }
        Relationships: []
      }
      winning_bets: {
        Row: {
          amount: number
          bet_date: string | null
          created_at: string
          description: string
          id: string
          member_key: string
          season_year: number
        }
        Insert: {
          amount?: number
          bet_date?: string | null
          created_at?: string
          description: string
          id?: string
          member_key: string
          season_year: number
        }
        Update: {
          amount?: number
          bet_date?: string | null
          created_at?: string
          description?: string
          id?: string
          member_key?: string
          season_year?: number
        }
        Relationships: [
          {
            foreignKeyName: "winning_bets_member_key_fkey"
            columns: ["member_key"]
            isOneToOne: false
            referencedRelation: "club_members"
            referencedColumns: ["member_key"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      credit_heado_weekly: { Args: never; Returns: undefined }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_guest_account: { Args: never; Returns: boolean }
      record_app_open: { Args: never; Returns: number }
      record_app_time: { Args: { _seconds: number }; Returns: undefined }
    }
    Enums: {
      app_role: "admin" | "member"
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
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
      app_role: ["admin", "member"],
    },
  },
} as const
