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
    PostgrestVersion: "14.4"
  }
  public: {
    Tables: {
      app_config: {
        Row: {
          created_at: string
          key: string
          updated_at: string
          value: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          key: string
          updated_at?: string
          value: string
        }
        Update: {
          created_at?: string
          key?: string
          updated_at?: string
          value?: string
        }
        Relationships: []
      }
      audit_logs: {
        Row: {
          action: string
          created_at: string
          entity_id: string | null
          entity_type: string
          id: string
          metadata: Json | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          created_at?: string
          entity_id?: string | null
          entity_type: string
          id?: string
          metadata?: Json | null
          user_id: string
        }
        Update: {
          action?: string
          created_at?: string
          entity_id?: string | null
          entity_type?: string
          id?: string
          metadata?: Json | null
          user_id?: string
        }
        Relationships: []
      }
      contributions: {
        Row: {
          amount: number
          collector_ok: boolean
          created_at: string
          currency: string
          date: string
          eur_amount: number | null
          event_id: string
          id: string
          method: Database["public"]["Enums"]["payment_method"]
          notes: string | null
          objective_id: string | null
          personal_obj_id: string | null
          rejection_count: number
          rejection_reason: string | null
          screenshot_name: string | null
          status: Database["public"]["Enums"]["contribution_status"]
          supervisor_ok: boolean
          time: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          collector_ok?: boolean
          created_at?: string
          currency?: string
          date?: string
          eur_amount?: number | null
          event_id: string
          id?: string
          method?: Database["public"]["Enums"]["payment_method"]
          notes?: string | null
          objective_id?: string | null
          personal_obj_id?: string | null
          rejection_count?: number
          rejection_reason?: string | null
          screenshot_name?: string | null
          status?: Database["public"]["Enums"]["contribution_status"]
          supervisor_ok?: boolean
          time?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          amount?: number
          collector_ok?: boolean
          created_at?: string
          currency?: string
          date?: string
          eur_amount?: number | null
          event_id?: string
          id?: string
          method?: Database["public"]["Enums"]["payment_method"]
          notes?: string | null
          objective_id?: string | null
          personal_obj_id?: string | null
          rejection_count?: number
          rejection_reason?: string | null
          screenshot_name?: string | null
          status?: Database["public"]["Enums"]["contribution_status"]
          supervisor_ok?: boolean
          time?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "contributions_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contributions_objective_id_fkey"
            columns: ["objective_id"]
            isOneToOne: false
            referencedRelation: "event_objectives"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contributions_personal_obj_id_fkey"
            columns: ["personal_obj_id"]
            isOneToOne: false
            referencedRelation: "personal_objectives"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_contributions_event"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_contributions_objective"
            columns: ["objective_id"]
            isOneToOne: false
            referencedRelation: "event_objectives"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_contributions_personal_obj"
            columns: ["personal_obj_id"]
            isOneToOne: false
            referencedRelation: "personal_objectives"
            referencedColumns: ["id"]
          },
        ]
      }
      daily_validations: {
        Row: {
          date: string
          event_id: string
          id: string
          total: number
          validated_at: string
          validated_by: string
        }
        ComputedFields: never
        Insert: {
          date: string
          event_id: string
          id?: string
          total?: number
          validated_at?: string
          validated_by: string
        }
        Update: {
          date?: string
          event_id?: string
          id?: string
          total?: number
          validated_at?: string
          validated_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "daily_validations_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_daily_validations_event"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      event_objectives: {
        Row: {
          collected: number
          created_at: string
          event_id: string
          id: string
          target_amount: number
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          collected?: number
          created_at?: string
          event_id: string
          id?: string
          target_amount?: number
          title: string
          updated_at?: string
        }
        Update: {
          collected?: number
          created_at?: string
          event_id?: string
          id?: string
          target_amount?: number
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_objectives_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_event_objectives_event"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      events: {
        Row: {
          collector_id: string | null
          created_at: string
          created_by: string | null
          description: string | null
          end_date: string
          id: string
          manager_id: string | null
          start_date: string
          status: Database["public"]["Enums"]["event_status"]
          supervisor_id: string | null
          title: string
          total_collected: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          collector_id?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          end_date: string
          id?: string
          manager_id?: string | null
          start_date: string
          status?: Database["public"]["Enums"]["event_status"]
          supervisor_id?: string | null
          title: string
          total_collected?: number
          updated_at?: string
        }
        Update: {
          collector_id?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          end_date?: string
          id?: string
          manager_id?: string | null
          start_date?: string
          status?: Database["public"]["Enums"]["event_status"]
          supervisor_id?: string | null
          title?: string
          total_collected?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "events_collector_id_fkey"
            columns: ["collector_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "events_manager_id_fkey"
            columns: ["manager_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "events_supervisor_id_fkey"
            columns: ["supervisor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      exchange_rate_settings: {
        Row: {
          created_at: string
          currency_pair: string
          id: string
          rate: number
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          currency_pair?: string
          id?: string
          rate?: number
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          created_at?: string
          currency_pair?: string
          id?: string
          rate?: number
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      groups: {
        Row: {
          created_at: string
          description: string | null
          id: string
          leader_id: string | null
          name: string
          type: Database["public"]["Enums"]["group_type"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          leader_id?: string | null
          name: string
          type?: Database["public"]["Enums"]["group_type"]
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          leader_id?: string | null
          name?: string
          type?: Database["public"]["Enums"]["group_type"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "fk_groups_leader"
            columns: ["leader_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      invitations: {
        Row: {
          created_at: string
          created_by: string
          daara_id: string | null
          expires_at: string
          group_id: string | null
          id: string
          name: string | null
          phone: string | null
          role: Database["public"]["Enums"]["app_role"]
          token: string
          used: boolean
          used_by: string | null
          sms_count: number
          last_sms_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          daara_id?: string | null
          expires_at?: string
          group_id?: string | null
          id?: string
          name?: string | null
          phone?: string | null
          role?: Database["public"]["Enums"]["app_role"]
          token?: string
          used?: boolean
          used_by?: string | null
          sms_count?: number
          last_sms_at?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string
          daara_id?: string | null
          expires_at?: string
          group_id?: string | null
          id?: string
          name?: string | null
          phone?: string | null
          role?: Database["public"]["Enums"]["app_role"]
          token?: string
          used?: boolean
          used_by?: string | null
          sms_count?: number
          last_sms_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fk_invitations_daara"
            columns: ["daara_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_invitations_group"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invitations_daara_id_fkey"
            columns: ["daara_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invitations_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
        ]
      }
      notification_reads: {
        Row: {
          notification_id: string
          read_at: string
          user_id: string
        }
        Insert: {
          notification_id: string
          read_at?: string
          user_id: string
        }
        Update: {
          notification_id?: string
          read_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notification_reads_notification_id_fkey"
            columns: ["notification_id"]
            isOneToOne: false
            referencedRelation: "notifications"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          body: string | null
          created_at: string
          icon: string | null
          id: string
          read: boolean
          target_user_id: string | null
          title: string
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          created_at?: string
          icon?: string | null
          id?: string
          read?: boolean
          target_user_id?: string | null
          title: string
        }
        Update: {
          body?: string | null
          created_at?: string
          icon?: string | null
          id?: string
          read?: boolean
          target_user_id?: string | null
          title?: string
        }
        Relationships: []
      }
      otp_codes: {
        Row: {
          attempts: number
          blocked_until: string | null
          code: string
          created_at: string
          expires_at: string
          id: string
          phone: string
          used: boolean
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          blocked_until?: string | null
          code: string
          created_at?: string
          expires_at?: string
          id?: string
          phone: string
          used?: boolean
        }
        Update: {
          attempts?: number
          blocked_until?: string | null
          code?: string
          created_at?: string
          expires_at?: string
          id?: string
          phone?: string
          used?: boolean
        }
        Relationships: []
      }
      personal_objectives: {
        Row: {
          created_at: string
          event_id: string
          id: string
          note: string | null
          target_amount: number
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          event_id: string
          id?: string
          note?: string | null
          target_amount?: number
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          event_id?: string
          id?: string
          note?: string | null
          target_amount?: number
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fk_personal_objectives_event"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "personal_objectives_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          active: boolean
          avatar: string | null
          created_at: string
          daara_id: string | null
          email: string | null
          group_id: string | null
          id: string
          name: string
          phone: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          avatar?: string | null
          created_at?: string
          daara_id?: string | null
          email?: string | null
          group_id?: string | null
          id?: string
          name: string
          phone?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          active?: boolean
          avatar?: string | null
          created_at?: string
          daara_id?: string | null
          email?: string | null
          group_id?: string | null
          id?: string
          name?: string
          phone?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_daara_id_fkey"
            columns: ["daara_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profiles_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
        ]
      }
      push_subscriptions: {
        Row: {
          auth: string
          created_at: string
          endpoint: string
          id: string
          p256dh: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          auth: string
          created_at?: string
          endpoint: string
          id?: string
          p256dh: string
          user_id: string
        }
        Update: {
          auth?: string
          created_at?: string
          endpoint?: string
          id?: string
          p256dh?: string
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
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
      can_see_event: {
        Args: { _event_id: string; _user_id: string }
        Returns: boolean
      }
      create_contribution: {
        Args: {
          _amount: number
          _currency?: string
          _date?: string
          _eur_amount?: number
          _event_id: string
          _method: Database["public"]["Enums"]["payment_method"]
          _notes?: string
          _objective_id?: string
          _personal_obj_id?: string
          _screenshot_name?: string
          _time?: string
        }
        Returns: Database["public"]["Tables"]["contributions"]["Row"]
      }
      fmt_contribution_amount: {
        Args: { _amount: number; _currency: string; _eur: number }
        Returns: string
      }
      force_close_event: { Args: { _event_id: string }; Returns: number }
      get_invitation_by_token: {
        Args: { _token: string }
        Returns: {
          daara_id: string
          expires_at: string
          group_id: string
          id: string
          name: string
          phone: string
          role: Database["public"]["Enums"]["app_role"]
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_admin: { Args: { _user_id: string }; Returns: boolean }
      is_group_leader: {
        Args: { _group_id: string; _user_id: string }
        Returns: boolean
      }
      is_staff: { Args: { _user_id: string }; Returns: boolean }
      mark_notifications_read: { Args: { _ids: string[] }; Returns: undefined }
      my_profile_id: { Args: { _user_id: string }; Returns: string }
      resubmit_contribution: {
        Args: { _amount?: number; _contribution_id: string; _notes?: string }
        Returns: {
          amount: number
          collector_ok: boolean
          created_at: string
          currency: string
          date: string
          eur_amount: number | null
          event_id: string
          id: string
          method: Database["public"]["Enums"]["payment_method"]
          notes: string | null
          objective_id: string | null
          personal_obj_id: string | null
          rejection_count: number
          rejection_reason: string | null
          screenshot_name: string | null
          status: Database["public"]["Enums"]["contribution_status"]
          supervisor_ok: boolean
          time: string
          updated_at: string
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "contributions"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      shares_group: {
        Args: { _daara_id: string; _group_id: string; _viewer: string }
        Returns: boolean
      }
      validate_contribution: {
        Args: { _action: string; _contribution_id: string; _reason?: string }
        Returns: {
          amount: number
          collector_ok: boolean
          created_at: string
          currency: string
          date: string
          eur_amount: number | null
          event_id: string
          id: string
          method: Database["public"]["Enums"]["payment_method"]
          notes: string | null
          objective_id: string | null
          personal_obj_id: string | null
          rejection_count: number
          rejection_reason: string | null
          screenshot_name: string | null
          status: Database["public"]["Enums"]["contribution_status"]
          supervisor_ok: boolean
          time: string
          updated_at: string
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "contributions"
          isOneToOne: true
          isSetofReturn: false
        }
      }
    }
    Enums: {
      app_role:
        | "super_admin"
        | "admin"
        | "dieuwrigne_universelle"
        | "dieuwrigne_dynamique"
        | "dieuwrigne_pilote"
        | "dieuwrigne_polyvant"
        | "dieuwrigne"
        | "taloube"
      contribution_status:
        | "pending_collector"
        | "pending_supervisor"
        | "validated"
        | "rejected"
        | "expired"
        | "permanently_rejected"
      event_status: "active" | "closed"
      group_type: "groupe" | "daara"
      payment_method: "wave" | "orange_money" | "especes" | "virement"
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
      app_role: [
        "super_admin",
        "admin",
        "dieuwrigne_universelle",
        "dieuwrigne_dynamique",
        "dieuwrigne_pilote",
        "dieuwrigne_polyvant",
        "dieuwrigne",
        "taloube",
      ],
      contribution_status: [
        "pending_collector",
        "pending_supervisor",
        "validated",
        "rejected",
        "expired",
        "permanently_rejected",
      ],
      event_status: ["active", "closed"],
      group_type: ["groupe", "daara"],
      payment_method: ["wave", "orange_money", "especes", "virement"],
    },
  },
} as const
