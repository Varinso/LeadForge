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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      calendar_events: {
        Row: {
          created_at: string
          ends_at: string | null
          id: string
          kind: string
          lead_id: string | null
          notes: string | null
          starts_at: string
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          ends_at?: string | null
          id?: string
          kind?: string
          lead_id?: string | null
          notes?: string | null
          starts_at: string
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          ends_at?: string | null
          id?: string
          kind?: string
          lead_id?: string | null
          notes?: string | null
          starts_at?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "calendar_events_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
        ]
      }
      call_logs: {
        Row: {
          called_at: string
          created_at: string
          disposition: string
          duration_seconds: number | null
          follow_up_at: string | null
          id: string
          lead_id: string
          notes: string | null
          recording_url: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          called_at?: string
          created_at?: string
          disposition: string
          duration_seconds?: number | null
          follow_up_at?: string | null
          id?: string
          lead_id: string
          notes?: string | null
          recording_url?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          called_at?: string
          created_at?: string
          disposition?: string
          duration_seconds?: number | null
          follow_up_at?: string | null
          id?: string
          lead_id?: string
          notes?: string | null
          recording_url?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "call_logs_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
        ]
      }
      campaigns: {
        Row: {
          created_at: string
          error_message: string | null
          id: string
          location: string
          max_leads: number
          name: string
          niche: string
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          error_message?: string | null
          id?: string
          location: string
          max_leads?: number
          name: string
          niche: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          error_message?: string | null
          id?: string
          location?: string
          max_leads?: number
          name?: string
          niche?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      email_sends: {
        Row: {
          body: string
          created_at: string
          error_message: string | null
          first_opened_at: string | null
          gmail_message_id: string | null
          gmail_thread_id: string | null
          id: string
          last_opened_at: string | null
          lead_id: string
          open_count: number
          provider: string
          replied_at: string | null
          reply_snippet: string | null
          sent_at: string
          subject: string
          to_email: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          error_message?: string | null
          first_opened_at?: string | null
          gmail_message_id?: string | null
          gmail_thread_id?: string | null
          id?: string
          last_opened_at?: string | null
          lead_id: string
          open_count?: number
          provider?: string
          replied_at?: string | null
          reply_snippet?: string | null
          sent_at?: string
          subject: string
          to_email: string
          user_id: string
        }
        Update: {
          body?: string
          created_at?: string
          error_message?: string | null
          first_opened_at?: string | null
          gmail_message_id?: string | null
          gmail_thread_id?: string | null
          id?: string
          last_opened_at?: string | null
          lead_id?: string
          open_count?: number
          provider?: string
          replied_at?: string | null
          reply_snippet?: string | null
          sent_at?: string
          subject?: string
          to_email?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "email_sends_lead_id_fkey"
            columns: ["lead_id"]
            isOneToOne: false
            referencedRelation: "leads"
            referencedColumns: ["id"]
          },
        ]
      }
      leads: {
        Row: {
          address: string | null
          ai_summary: string | null
          call_script: string | null
          campaign_id: string
          category: string | null
          created_at: string
          drafts_updated_at: string | null
          email: string | null
          email_body: string | null
          email_subject: string | null
          ghl_contact_id: string | null
          ghl_synced_at: string | null
          id: string
          lead_score: number | null
          name: string
          outreach_hooks: Json | null
          phone: string | null
          rating: number | null
          review_count: number | null
          score_reasons: Json | null
          score_tier: string | null
          scored_at: string | null
          status: string
          updated_at: string
          user_id: string
          website: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          ai_summary?: string | null
          call_script?: string | null
          campaign_id: string
          category?: string | null
          created_at?: string
          drafts_updated_at?: string | null
          email?: string | null
          email_body?: string | null
          email_subject?: string | null
          ghl_contact_id?: string | null
          ghl_synced_at?: string | null
          id?: string
          lead_score?: number | null
          name: string
          outreach_hooks?: Json | null
          phone?: string | null
          rating?: number | null
          review_count?: number | null
          score_reasons?: Json | null
          score_tier?: string | null
          scored_at?: string | null
          status?: string
          updated_at?: string
          user_id: string
          website?: string | null
        }
        Update: {
          address?: string | null
          ai_summary?: string | null
          call_script?: string | null
          campaign_id?: string
          category?: string | null
          created_at?: string
          drafts_updated_at?: string | null
          email?: string | null
          email_body?: string | null
          email_subject?: string | null
          ghl_contact_id?: string | null
          ghl_synced_at?: string | null
          id?: string
          lead_score?: number | null
          name?: string
          outreach_hooks?: Json | null
          phone?: string | null
          rating?: number | null
          review_count?: number | null
          score_reasons?: Json | null
          score_tier?: string | null
          scored_at?: string | null
          status?: string
          updated_at?: string
          user_id?: string
          website?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "leads_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          agency_name: string | null
          created_at: string
          full_name: string | null
          id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          agency_name?: string | null
          created_at?: string
          full_name?: string | null
          id: string
          updated_at?: string
        }
        Update: {
          agency_name?: string | null
          created_at?: string
          full_name?: string | null
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
      user_email_settings: {
        Row: {
          created_at: string
          from_email: string | null
          gmail_access_token: string | null
          gmail_email: string | null
          gmail_last_history_id: string | null
          gmail_refresh_token: string | null
          gmail_token_expires_at: string | null
          reply_to: string | null
          sender_name: string | null
          signature: string | null
          smtp_host: string | null
          smtp_password: string | null
          smtp_port: number | null
          smtp_user: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          from_email?: string | null
          gmail_access_token?: string | null
          gmail_email?: string | null
          gmail_last_history_id?: string | null
          gmail_refresh_token?: string | null
          gmail_token_expires_at?: string | null
          reply_to?: string | null
          sender_name?: string | null
          signature?: string | null
          smtp_host?: string | null
          smtp_password?: string | null
          smtp_port?: number | null
          smtp_user?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          from_email?: string | null
          gmail_access_token?: string | null
          gmail_email?: string | null
          gmail_last_history_id?: string | null
          gmail_refresh_token?: string | null
          gmail_token_expires_at?: string | null
          reply_to?: string | null
          sender_name?: string | null
          signature?: string | null
          smtp_host?: string | null
          smtp_password?: string | null
          smtp_port?: number | null
          smtp_user?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_ghl_settings: {
        Row: {
          agent_phone: string | null
          api_key: string
          created_at: string
          location_id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          agent_phone?: string | null
          api_key: string
          created_at?: string
          location_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          agent_phone?: string | null
          api_key?: string
          created_at?: string
          location_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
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
