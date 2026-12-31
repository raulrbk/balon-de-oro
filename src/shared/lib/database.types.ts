export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  public: {
    Tables: {
      group_admins: {
        Row: {
          group_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          group_id: string
          user_id: string
        }
        Update: {
          group_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'group_admins_group_id_fkey'
            columns: ['group_id']
            isOneToOne: false
            referencedRelation: 'groups'
            referencedColumns: ['id']
          },
        ]
      }
      group_invites: {
        Row: {
          created_at: string
          created_by: string | null
          expires_at: string
          group_id: string
          token: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          expires_at: string
          group_id: string
          token: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          expires_at?: string
          group_id?: string
          token?: string
        }
        Relationships: [
          {
            foreignKeyName: 'group_invites_group_id_fkey'
            columns: ['group_id']
            isOneToOne: true
            referencedRelation: 'groups'
            referencedColumns: ['id']
          },
        ]
      }
      groups: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          name: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          name?: string
        }
        Relationships: []
      }
      player_invites: {
        Row: {
          created_at: string
          created_by: string | null
          expires_at: string
          player_id: string
          token: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          expires_at: string
          player_id: string
          token: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          expires_at?: string
          player_id?: string
          token?: string
        }
        Relationships: [
          {
            foreignKeyName: 'player_invites_player_id_fkey'
            columns: ['player_id']
            isOneToOne: true
            referencedRelation: 'players'
            referencedColumns: ['id']
          },
        ]
      }
      players: {
        Row: {
          created_at: string
          display_name: string
          group_id: string
          id: string
          is_active: boolean
          photo_path: string | null
          preferred_position: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_name: string
          group_id: string
          id?: string
          is_active?: boolean
          photo_path?: string | null
          preferred_position?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string
          display_name?: string
          group_id?: string
          id?: string
          is_active?: boolean
          photo_path?: string | null
          preferred_position?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: 'players_group_id_fkey'
            columns: ['group_id']
            isOneToOne: false
            referencedRelation: 'groups'
            referencedColumns: ['id']
          },
        ]
      }
      seasons: {
        Row: {
          closed_at: string | null
          group_id: string
          id: string
          min_attendance: number
          name: string
          pts_assist: number
          pts_clean_sheet: number
          pts_draw: number
          pts_goal: number
          pts_mvp: number
          pts_own_goal: number
          pts_win: number
          started_at: string
          voting_hours: number
        }
        ComputedFields: never
        Insert: {
          closed_at?: string | null
          group_id: string
          id?: string
          min_attendance?: number
          name: string
          pts_assist?: number
          pts_clean_sheet?: number
          pts_draw?: number
          pts_goal?: number
          pts_mvp?: number
          pts_own_goal?: number
          pts_win?: number
          started_at?: string
          voting_hours?: number
        }
        Update: {
          closed_at?: string | null
          group_id?: string
          id?: string
          min_attendance?: number
          name?: string
          pts_assist?: number
          pts_clean_sheet?: number
          pts_draw?: number
          pts_goal?: number
          pts_mvp?: number
          pts_own_goal?: number
          pts_win?: number
          started_at?: string
          voting_hours?: number
        }
        Relationships: [
          {
            foreignKeyName: 'seasons_group_id_fkey'
            columns: ['group_id']
            isOneToOne: false
            referencedRelation: 'groups'
            referencedColumns: ['id']
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      add_guest: {
        Args: { member_name: string; member_position: string; target_group: string }
        Returns: string
      }
      claim_player: { Args: { invite_token: string }; Returns: string }
      clear_player_photo: { Args: { target_player: string }; Returns: string }
      close_season: { Args: { target_season: string }; Returns: undefined }
      create_group: { Args: { group_name: string; member_name: string }; Returns: string }
      join_group: { Args: { invite_token: string; member_name: string }; Returns: string }
      preview_invite: {
        Args: { invite_token: string }
        Returns: {
          group_id: string
          group_name: string
          status: string
        }[]
      }
      preview_player_invite: {
        Args: { invite_token: string }
        Returns: {
          group_name: string
          own_photo: string
          player_name: string
          player_position: string
          replaces: boolean
        }[]
      }
      readmit_member: { Args: { target_player: string }; Returns: undefined }
      remove_member: { Args: { target_player: string }; Returns: undefined }
      rename_group: { Args: { new_name: string; target_group: string }; Returns: undefined }
      renew_invite: { Args: { target_group: string }; Returns: string }
      renew_player_invite: { Args: { target_player: string }; Returns: string }
      reopen_season: { Args: { target_season: string }; Returns: undefined }
      revoke_invite: { Args: { target_group: string }; Returns: undefined }
      set_group_admin: { Args: { make_admin: boolean; target_player: string }; Returns: undefined }
      set_player_photo: { Args: { photo: string; target_player: string }; Returns: string }
      start_season: { Args: { season_name: string; target_group: string }; Returns: string }
      update_player: {
        Args: { new_name: string; new_position: string; target_player: string }
        Returns: undefined
      }
      update_season: {
        Args: {
          assist: number
          attendance: number
          clean_sheet: number
          draw: number
          goal: number
          hours: number
          mvp: number
          new_name: string
          own_goal: number
          target_season: string
          win: number
        }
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

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, 'public'>]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    ? (DefaultSchema['Tables'] & DefaultSchema['Views'])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema['Enums'] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums']
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums'][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema['Enums']
    ? DefaultSchema['Enums'][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema['CompositeTypes'] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes']
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes'][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema['CompositeTypes']
    ? DefaultSchema['CompositeTypes'][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
