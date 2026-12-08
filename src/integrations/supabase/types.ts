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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      agent_action_requests: {
        Row: {
          account_id: string
          arguments: NonNullable<Json>
          conversation_id: string
          created_at: string
          id: string
          result: Json | null
          status: string
          tool_slug: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          arguments?: NonNullable<Json>
          conversation_id: string
          created_at?: string
          id?: string
          result?: Json | null
          status?: string
          tool_slug: string
          updated_at?: string
          user_id: string
        }
        Update: {
          account_id?: string
          arguments?: NonNullable<Json>
          conversation_id?: string
          created_at?: string
          id?: string
          result?: Json | null
          status?: string
          tool_slug?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "agent_action_requests_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      agent_artifacts: {
        Row: {
          bot_id: string | null
          created_at: string
          id: string
          mime: string
          name: string
          size_bytes: number
          storage_path: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          bot_id?: string | null
          created_at?: string
          id?: string
          mime: string
          name: string
          size_bytes: number
          storage_path: string
          updated_at?: string
          user_id: string
        }
        Update: {
          bot_id?: string | null
          created_at?: string
          id?: string
          mime?: string
          name?: string
          size_bytes?: number
          storage_path?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "agent_artifacts_bot_id_fkey"
            columns: ["bot_id"]
            isOneToOne: false
            referencedRelation: "bots"
            referencedColumns: ["id"]
          },
        ]
      }
      agent_browser_contexts: {
        Row: {
          bot_id: string
          browser_use_profile_id: string | null
          context_id: string | null
          created_at: string
          hyperbrowser_profile_id: string | null
          hyperbrowser_profiles: NonNullable<Json>
          id: string
          lease_token: string | null
          lease_until: string | null
          project_id: string | null
          session_connect_url: string | null
          session_expires_at: string | null
          session_id: string | null
          session_key_id: string | null
          session_live_url: string | null
          session_provider: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          bot_id: string
          browser_use_profile_id?: string | null
          context_id?: string | null
          created_at?: string
          hyperbrowser_profile_id?: string | null
          hyperbrowser_profiles?: NonNullable<Json>
          id?: string
          lease_token?: string | null
          lease_until?: string | null
          project_id?: string | null
          session_connect_url?: string | null
          session_expires_at?: string | null
          session_id?: string | null
          session_key_id?: string | null
          session_live_url?: string | null
          session_provider?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          bot_id?: string
          browser_use_profile_id?: string | null
          context_id?: string | null
          created_at?: string
          hyperbrowser_profile_id?: string | null
          hyperbrowser_profiles?: NonNullable<Json>
          id?: string
          lease_token?: string | null
          lease_until?: string | null
          project_id?: string | null
          session_connect_url?: string | null
          session_expires_at?: string | null
          session_id?: string | null
          session_key_id?: string | null
          session_live_url?: string | null
          session_provider?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "agent_browser_contexts_bot_id_fkey"
            columns: ["bot_id"]
            isOneToOne: true
            referencedRelation: "bots"
            referencedColumns: ["id"]
          },
        ]
      }
      agent_calls: {
        Row: {
          bot_id: string | null
          conversation_id: string | null
          created_at: string
          id: string
          kind: string
          reason: string
          ring_at: string
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          bot_id?: string | null
          conversation_id?: string | null
          created_at?: string
          id?: string
          kind?: string
          reason?: string
          ring_at?: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          bot_id?: string | null
          conversation_id?: string | null
          created_at?: string
          id?: string
          kind?: string
          reason?: string
          ring_at?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "agent_calls_bot_id_fkey"
            columns: ["bot_id"]
            isOneToOne: false
            referencedRelation: "bots"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agent_calls_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      agent_documents: {
        Row: {
          bot_id: string | null
          content: string
          created_at: string
          id: string
          mime: string
          name: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          bot_id?: string | null
          content: string
          created_at?: string
          id?: string
          mime: string
          name: string
          updated_at?: string
          user_id: string
        }
        Update: {
          bot_id?: string | null
          content?: string
          created_at?: string
          id?: string
          mime?: string
          name?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "agent_documents_bot_id_fkey"
            columns: ["bot_id"]
            isOneToOne: false
            referencedRelation: "bots"
            referencedColumns: ["id"]
          },
        ]
      }
      agent_jobs: {
        Row: {
          bot_id: string | null
          conversation_id: string
          created_at: string
          cursor_at: string
          error: string | null
          event_id: string | null
          goal: string
          id: string
          result: string | null
          status: string
          system_prompt: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          bot_id?: string | null
          conversation_id: string
          created_at?: string
          cursor_at?: string
          error?: string | null
          event_id?: string | null
          goal: string
          id?: string
          result?: string | null
          status?: string
          system_prompt: string
          updated_at?: string
          user_id: string
        }
        Update: {
          bot_id?: string | null
          conversation_id?: string
          created_at?: string
          cursor_at?: string
          error?: string | null
          event_id?: string | null
          goal?: string
          id?: string
          result?: string | null
          status?: string
          system_prompt?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "agent_jobs_bot_id_fkey"
            columns: ["bot_id"]
            isOneToOne: false
            referencedRelation: "bots"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agent_jobs_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      agent_memories: {
        Row: {
          bot_id: string | null
          content: string
          created_at: string
          id: string
          kind: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          bot_id?: string | null
          content: string
          created_at?: string
          id?: string
          kind?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          bot_id?: string | null
          content?: string
          created_at?: string
          id?: string
          kind?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "agent_memories_bot_id_fkey"
            columns: ["bot_id"]
            isOneToOne: false
            referencedRelation: "bots"
            referencedColumns: ["id"]
          },
        ]
      }
      agent_routine_runs: {
        Row: {
          created_at: string
          error: string | null
          id: string
          result: string | null
          routine_id: string
          scheduled_at: string
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          error?: string | null
          id?: string
          result?: string | null
          routine_id: string
          scheduled_at: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          error?: string | null
          id?: string
          result?: string | null
          routine_id?: string
          scheduled_at?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "agent_routine_runs_routine_id_fkey"
            columns: ["routine_id"]
            isOneToOne: false
            referencedRelation: "agent_routines"
            referencedColumns: ["id"]
          },
        ]
      }
      agent_routines: {
        Row: {
          active: boolean
          conversation_id: string
          created_at: string
          goal: string
          id: string
          interval_hours: number
          interval_minutes: number | null
          last_error: string | null
          last_result: string | null
          lease_until: string | null
          next_run_at: string
          schedule_anchor_at: string | null
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          conversation_id: string
          created_at?: string
          goal: string
          id?: string
          interval_hours: number
          interval_minutes?: number | null
          last_error?: string | null
          last_result?: string | null
          lease_until?: string | null
          next_run_at: string
          schedule_anchor_at?: string | null
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          active?: boolean
          conversation_id?: string
          created_at?: string
          goal?: string
          id?: string
          interval_hours?: number
          interval_minutes?: number | null
          last_error?: string | null
          last_result?: string | null
          lease_until?: string | null
          next_run_at?: string
          schedule_anchor_at?: string | null
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "agent_routines_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      agent_runs: {
        Row: {
          attempts: number
          bot_id: string | null
          conversation_id: string
          created_at: string
          cursor_at: string
          error: string | null
          id: string
          lease_until: string | null
          state: Json | null
          status: string
          time_zone: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          bot_id?: string | null
          conversation_id: string
          created_at?: string
          cursor_at?: string
          error?: string | null
          id: string
          lease_until?: string | null
          state?: Json | null
          status?: string
          time_zone?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          attempts?: number
          bot_id?: string | null
          conversation_id?: string
          created_at?: string
          cursor_at?: string
          error?: string | null
          id?: string
          lease_until?: string | null
          state?: Json | null
          status?: string
          time_zone?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "agent_runs_bot_id_fkey"
            columns: ["bot_id"]
            isOneToOne: false
            referencedRelation: "bots"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agent_runs_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      agent_sandboxes: {
        Row: {
          access_token: string | null
          conversation_id: string
          created_at: string
          domain: string
          sandbox_id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          access_token?: string | null
          conversation_id: string
          created_at?: string
          domain?: string
          sandbox_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          access_token?: string | null
          conversation_id?: string
          created_at?: string
          domain?: string
          sandbox_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "agent_sandboxes_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: true
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      agent_trials: {
        Row: {
          ends_at: string
          started_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          ends_at?: string
          started_at?: string
          user_id: string
        }
        Update: {
          ends_at?: string
          started_at?: string
          user_id?: string
        }
        Relationships: []
      }
      agent_usage_balances: {
        Row: {
          allowance_usd: number
          created_at: string
          spent_usd: number
          updated_at: string
          usage_day: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          allowance_usd?: number
          created_at?: string
          spent_usd?: number
          updated_at?: string
          usage_day?: string
          user_id: string
        }
        Update: {
          allowance_usd?: number
          created_at?: string
          spent_usd?: number
          updated_at?: string
          usage_day?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "agent_usage_balances_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      agent_usage_operations: {
        Row: {
          amount_usd: number
          created_at: string
          id: string
          operation_key: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount_usd: number
          created_at?: string
          id?: string
          operation_key: string
          updated_at?: string
          user_id: string
        }
        Update: {
          amount_usd?: number
          created_at?: string
          id?: string
          operation_key?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "agent_usage_operations_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      bot_group_members: {
        Row: {
          bot_id: string
          created_at: string
          group_id: string
          position: number
        }
        ComputedFields: never
        Insert: {
          bot_id: string
          created_at?: string
          group_id: string
          position?: number
        }
        Update: {
          bot_id?: string
          created_at?: string
          group_id?: string
          position?: number
        }
        Relationships: [
          {
            foreignKeyName: "bot_group_members_bot_id_fkey"
            columns: ["bot_id"]
            isOneToOne: false
            referencedRelation: "bots"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bot_group_members_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "bot_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      bot_groups: {
        Row: {
          avatar_url: string | null
          category: string
          coordinator_id: string | null
          created_at: string
          description: string | null
          id: string
          name: string
          owner_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          category?: string
          coordinator_id?: string | null
          created_at?: string
          description?: string | null
          id?: string
          name: string
          owner_id: string
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          category?: string
          coordinator_id?: string | null
          created_at?: string
          description?: string | null
          id?: string
          name?: string
          owner_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "bot_groups_coordinator_id_fkey"
            columns: ["coordinator_id"]
            isOneToOne: false
            referencedRelation: "bots"
            referencedColumns: ["id"]
          },
        ]
      }
      bot_phone_agents: {
        Row: {
          bot_id: string
          config_hash: string | null
          telnyx_assistant_id: string
          texml_app_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          bot_id: string
          config_hash?: string | null
          telnyx_assistant_id: string
          texml_app_id?: string | null
          updated_at?: string
        }
        Update: {
          bot_id?: string
          config_hash?: string | null
          telnyx_assistant_id?: string
          texml_app_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "bot_phone_agents_bot_id_fkey"
            columns: ["bot_id"]
            isOneToOne: true
            referencedRelation: "bots"
            referencedColumns: ["id"]
          },
        ]
      }
      bot_skills: {
        Row: {
          bot_id: string
          created_at: string
          description: string
          enabled: boolean
          id: string
          instructions: string
          name: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          bot_id: string
          created_at?: string
          description?: string
          enabled?: boolean
          id?: string
          instructions?: string
          name: string
          updated_at?: string
          user_id: string
        }
        Update: {
          bot_id?: string
          created_at?: string
          description?: string
          enabled?: boolean
          id?: string
          instructions?: string
          name?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "bot_skills_bot_id_fkey"
            columns: ["bot_id"]
            isOneToOne: false
            referencedRelation: "bots"
            referencedColumns: ["id"]
          },
        ]
      }
      bots: {
        Row: {
          category: string | null
          created_at: string
          description: string | null
          id: string
          instructions: string | null
          is_public: boolean
          look: NonNullable<Json>
          model: string | null
          name: string
          owner_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          created_at?: string
          description?: string | null
          id?: string
          instructions?: string | null
          is_public?: boolean
          look?: NonNullable<Json>
          model?: string | null
          name: string
          owner_id: string
          updated_at?: string
        }
        Update: {
          category?: string | null
          created_at?: string
          description?: string | null
          id?: string
          instructions?: string | null
          is_public?: boolean
          look?: NonNullable<Json>
          model?: string | null
          name?: string
          owner_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      card_billing: {
        Row: {
          card_agreement_id: string | null
          card_masked: string | null
          card_token: string | null
          check_order_id: string | null
          created_at: string
          failures: number
          interval: string
          last_error: string | null
          next_charge_at: string | null
          status: string
          tier: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          card_agreement_id?: string | null
          card_masked?: string | null
          card_token?: string | null
          check_order_id?: string | null
          created_at?: string
          failures?: number
          interval: string
          last_error?: string | null
          next_charge_at?: string | null
          status?: string
          tier: string
          updated_at?: string
          user_id: string
        }
        Update: {
          card_agreement_id?: string | null
          card_masked?: string | null
          card_token?: string | null
          check_order_id?: string | null
          created_at?: string
          failures?: number
          interval?: string
          last_error?: string | null
          next_charge_at?: string | null
          status?: string
          tier?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      channel_deliveries: {
        Row: {
          created_at: string
          event_id: string
          id: string
          identity_id: string | null
          platform: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          event_id: string
          id?: string
          identity_id?: string | null
          platform: string
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          event_id?: string
          id?: string
          identity_id?: string | null
          platform?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "channel_deliveries_identity_id_fkey"
            columns: ["identity_id"]
            isOneToOne: false
            referencedRelation: "channel_identities"
            referencedColumns: ["id"]
          },
        ]
      }
      channel_identities: {
        Row: {
          bot_id: string
          conversation_id: string | null
          created_at: string
          external_user_id: string
          id: string
          platform: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          bot_id: string
          conversation_id?: string | null
          created_at?: string
          external_user_id: string
          id?: string
          platform: string
          updated_at?: string
          user_id: string
        }
        Update: {
          bot_id?: string
          conversation_id?: string | null
          created_at?: string
          external_user_id?: string
          id?: string
          platform?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "channel_identities_bot_id_fkey"
            columns: ["bot_id"]
            isOneToOne: false
            referencedRelation: "bots"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "channel_identities_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      channel_pairings: {
        Row: {
          bot_id: string
          created_at: string
          expires_at: string
          id: string
          platform: string
          token_hash: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          bot_id: string
          created_at?: string
          expires_at: string
          id?: string
          platform: string
          token_hash: string
          updated_at?: string
          user_id: string
        }
        Update: {
          bot_id?: string
          created_at?: string
          expires_at?: string
          id?: string
          platform?: string
          token_hash?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "channel_pairings_bot_id_fkey"
            columns: ["bot_id"]
            isOneToOne: false
            referencedRelation: "bots"
            referencedColumns: ["id"]
          },
        ]
      }
      content_reports: {
        Row: {
          bot_id: string | null
          content_excerpt: string | null
          content_type: string | null
          created_at: string | null
          details: string | null
          id: string
          message_id: string | null
          reason: string
          session_id: string | null
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          bot_id?: string | null
          content_excerpt?: string | null
          content_type?: string | null
          created_at?: string | null
          details?: string | null
          id?: string
          message_id?: string | null
          reason: string
          session_id?: string | null
          status?: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          bot_id?: string | null
          content_excerpt?: string | null
          content_type?: string | null
          created_at?: string | null
          details?: string | null
          id?: string
          message_id?: string | null
          reason?: string
          session_id?: string | null
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      conversations: {
        Row: {
          bot_id: string | null
          created_at: string
          group_id: string | null
          id: string
          is_hidden: boolean
          stop_requested_at: string | null
          title: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          bot_id?: string | null
          created_at?: string
          group_id?: string | null
          id?: string
          is_hidden?: boolean
          stop_requested_at?: string | null
          title?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          bot_id?: string | null
          created_at?: string
          group_id?: string | null
          id?: string
          is_hidden?: boolean
          stop_requested_at?: string | null
          title?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "conversations_bot_id_fkey"
            columns: ["bot_id"]
            isOneToOne: false
            referencedRelation: "bots"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversations_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "bot_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      free_video_call_daily_usage: {
        Row: {
          call_day: string
          created_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          call_day?: string
          created_at?: string
          user_id: string
        }
        Update: {
          call_day?: string
          created_at?: string
          user_id?: string
        }
        Relationships: []
      }
      gift_cards: {
        Row: {
          code: string
          created_at: string
          id: string
          interval: string
          order_id: string
          purchaser_id: string
          redeemed_at: string | null
          redeemed_by: string | null
          status: string
          tier: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          id?: string
          interval: string
          order_id: string
          purchaser_id: string
          redeemed_at?: string | null
          redeemed_by?: string | null
          status?: string
          tier: string
          updated_at?: string
        }
        Update: {
          code?: string
          created_at?: string
          id?: string
          interval?: string
          order_id?: string
          purchaser_id?: string
          redeemed_at?: string | null
          redeemed_by?: string | null
          status?: string
          tier?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "gift_cards_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: true
            referencedRelation: "payment_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      messages: {
        Row: {
          bot_id: string | null
          content: string
          conversation_id: string
          created_at: string
          id: string
          metadata: NonNullable<Json>
          role: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          bot_id?: string | null
          content?: string
          conversation_id: string
          created_at?: string
          id?: string
          metadata?: NonNullable<Json>
          role?: string
          user_id: string
        }
        Update: {
          bot_id?: string | null
          content?: string
          conversation_id?: string
          created_at?: string
          id?: string
          metadata?: NonNullable<Json>
          role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "messages_bot_id_fkey"
            columns: ["bot_id"]
            isOneToOne: false
            referencedRelation: "bots"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      native_push_tokens: {
        Row: {
          created_at: string
          id: string
          package: string
          token: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          package?: string
          token: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          package?: string
          token?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      native_voice_devices: {
        Row: {
          created_at: string
          id: string
          last_used_at: string | null
          secret_hash: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          last_used_at?: string | null
          secret_hash: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          last_used_at?: string | null
          secret_hash?: string
          user_id?: string
        }
        Relationships: []
      }
      payment_orders: {
        Row: {
          amount: number
          checkout_ref: string | null
          created_at: string
          currency: string
          discount_percent: number
          id: string
          interval: string
          method: string | null
          provider: string
          provider_ref: string | null
          purpose: string
          status: string
          tier: string
          updated_at: string
          usd_amount: number | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          checkout_ref?: string | null
          created_at?: string
          currency: string
          discount_percent?: number
          id: string
          interval: string
          method?: string | null
          provider: string
          provider_ref?: string | null
          purpose?: string
          status?: string
          tier: string
          updated_at?: string
          usd_amount?: number | null
          user_id: string
        }
        Update: {
          amount?: number
          checkout_ref?: string | null
          created_at?: string
          currency?: string
          discount_percent?: number
          id?: string
          interval?: string
          method?: string | null
          provider?: string
          provider_ref?: string | null
          purpose?: string
          status?: string
          tier?: string
          updated_at?: string
          usd_amount?: number | null
          user_id?: string
        }
        Relationships: []
      }
      people_blocks: {
        Row: {
          blocked_id: string
          blocker_id: string
          created_at: string
        }
        ComputedFields: never
        Insert: {
          blocked_id: string
          blocker_id: string
          created_at?: string
        }
        Update: {
          blocked_id?: string
          blocker_id?: string
          created_at?: string
        }
        Relationships: []
      }
      people_group_invites: {
        Row: {
          created_at: string
          created_by: string
          thread_id: string
          token: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          thread_id: string
          token?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string
          thread_id?: string
          token?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "people_group_invites_thread_id_fkey"
            columns: ["thread_id"]
            isOneToOne: true
            referencedRelation: "people_threads"
            referencedColumns: ["id"]
          },
        ]
      }
      people_group_join_requests: {
        Row: {
          created_at: string
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          thread_id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          thread_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          thread_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "people_group_join_requests_thread_id_fkey"
            columns: ["thread_id"]
            isOneToOne: false
            referencedRelation: "people_threads"
            referencedColumns: ["id"]
          },
        ]
      }
      people_messages: {
        Row: {
          bot_id: string | null
          content: string
          created_at: string
          deleted_at: string | null
          edited_at: string | null
          id: string
          sender_id: string | null
          thread_id: string
        }
        ComputedFields: never
        Insert: {
          bot_id?: string | null
          content: string
          created_at?: string
          deleted_at?: string | null
          edited_at?: string | null
          id?: string
          sender_id?: string | null
          thread_id: string
        }
        Update: {
          bot_id?: string | null
          content?: string
          created_at?: string
          deleted_at?: string | null
          edited_at?: string | null
          id?: string
          sender_id?: string | null
          thread_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "people_messages_bot_id_fkey"
            columns: ["bot_id"]
            isOneToOne: false
            referencedRelation: "bots"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "people_messages_thread_id_fkey"
            columns: ["thread_id"]
            isOneToOne: false
            referencedRelation: "people_threads"
            referencedColumns: ["id"]
          },
        ]
      }
      people_reactions: {
        Row: {
          created_at: string
          emoji: string
          message_id: string
          thread_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          emoji: string
          message_id: string
          thread_id: string
          user_id?: string
        }
        Update: {
          created_at?: string
          emoji?: string
          message_id?: string
          thread_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "people_reactions_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "people_messages"
            referencedColumns: ["id"]
          },
        ]
      }
      people_thread_bots: {
        Row: {
          added_by: string
          bot_id: string
          created_at: string
          thread_id: string
        }
        ComputedFields: never
        Insert: {
          added_by: string
          bot_id: string
          created_at?: string
          thread_id: string
        }
        Update: {
          added_by?: string
          bot_id?: string
          created_at?: string
          thread_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "people_thread_bots_bot_id_fkey"
            columns: ["bot_id"]
            isOneToOne: false
            referencedRelation: "bots"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "people_thread_bots_thread_id_fkey"
            columns: ["thread_id"]
            isOneToOne: false
            referencedRelation: "people_threads"
            referencedColumns: ["id"]
          },
        ]
      }
      people_thread_members: {
        Row: {
          joined_at: string
          last_read_at: string
          role: string
          thread_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          joined_at?: string
          last_read_at?: string
          role?: string
          thread_id: string
          user_id: string
        }
        Update: {
          joined_at?: string
          last_read_at?: string
          role?: string
          thread_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "people_thread_members_thread_id_fkey"
            columns: ["thread_id"]
            isOneToOne: false
            referencedRelation: "people_threads"
            referencedColumns: ["id"]
          },
        ]
      }
      people_threads: {
        Row: {
          add_members_locked: boolean
          avatar_url: string | null
          created_at: string
          created_by: string
          description: string
          direct_key: string | null
          id: string
          join_requires_approval: boolean
          kind: string
          name: string | null
          updated_at: string
          username: string | null
        }
        ComputedFields: never
        Insert: {
          add_members_locked?: boolean
          avatar_url?: string | null
          created_at?: string
          created_by: string
          description?: string
          direct_key?: string | null
          id?: string
          join_requires_approval?: boolean
          kind?: string
          name?: string | null
          updated_at?: string
          username?: string | null
        }
        Update: {
          add_members_locked?: boolean
          avatar_url?: string | null
          created_at?: string
          created_by?: string
          description?: string
          direct_key?: string | null
          id?: string
          join_requires_approval?: boolean
          kind?: string
          name?: string | null
          updated_at?: string
          username?: string | null
        }
        Relationships: []
      }
      phone_calls: {
        Row: {
          agent_number: string | null
          agentphone_call_id: string | null
          bot_id: string | null
          call_control_id: string | null
          conversation_id: string | null
          counterpart: string
          created_at: string
          direction: string
          duration_sec: number | null
          ended_at: string | null
          error: string | null
          id: string
          purpose: string | null
          status: string
          summary: string | null
          telnyx_conversation_id: string | null
          transcript: NonNullable<Json>
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          agent_number?: string | null
          agentphone_call_id?: string | null
          bot_id?: string | null
          call_control_id?: string | null
          conversation_id?: string | null
          counterpart: string
          created_at?: string
          direction: string
          duration_sec?: number | null
          ended_at?: string | null
          error?: string | null
          id?: string
          purpose?: string | null
          status?: string
          summary?: string | null
          telnyx_conversation_id?: string | null
          transcript?: NonNullable<Json>
          updated_at?: string
          user_id: string
        }
        Update: {
          agent_number?: string | null
          agentphone_call_id?: string | null
          bot_id?: string | null
          call_control_id?: string | null
          conversation_id?: string | null
          counterpart?: string
          created_at?: string
          direction?: string
          duration_sec?: number | null
          ended_at?: string | null
          error?: string | null
          id?: string
          purpose?: string | null
          status?: string
          summary?: string | null
          telnyx_conversation_id?: string | null
          transcript?: NonNullable<Json>
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "phone_calls_bot_id_fkey"
            columns: ["bot_id"]
            isOneToOne: false
            referencedRelation: "bots"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "phone_calls_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      phone_numbers: {
        Row: {
          assigned_at: string | null
          bot_id: string | null
          created_at: string
          e164: string
          id: string
          owner_id: string | null
          telnyx_number_id: string
        }
        ComputedFields: never
        Insert: {
          assigned_at?: string | null
          bot_id?: string | null
          created_at?: string
          e164: string
          id?: string
          owner_id?: string | null
          telnyx_number_id: string
        }
        Update: {
          assigned_at?: string | null
          bot_id?: string | null
          created_at?: string
          e164?: string
          id?: string
          owner_id?: string | null
          telnyx_number_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "phone_numbers_bot_id_fkey"
            columns: ["bot_id"]
            isOneToOne: true
            referencedRelation: "bots"
            referencedColumns: ["id"]
          },
        ]
      }
      platform_app_api_keys: {
        Row: {
          app_id: string
          created_at: string
          created_by: string | null
          id: string
          key_hash: string
          last_four: string
          last_used_at: string | null
          monthly_request_limit: number | null
          name: string
          prefix: string
          rate_limit_rpm: number
          revoked_at: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          app_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          key_hash: string
          last_four: string
          last_used_at?: string | null
          monthly_request_limit?: number | null
          name?: string
          prefix: string
          rate_limit_rpm?: number
          revoked_at?: string | null
          status?: string
        }
        Update: {
          app_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          key_hash?: string
          last_four?: string
          last_used_at?: string | null
          monthly_request_limit?: number | null
          name?: string
          prefix?: string
          rate_limit_rpm?: number
          revoked_at?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "platform_app_api_keys_app_id_fkey"
            columns: ["app_id"]
            isOneToOne: false
            referencedRelation: "platform_apps"
            referencedColumns: ["id"]
          },
        ]
      }
      platform_apps: {
        Row: {
          client_id: string
          client_secret_hash: string | null
          client_secret_prefix: string | null
          client_type: string
          created_at: string
          description: string | null
          homepage_url: string | null
          id: string
          logo_url: string | null
          name: string
          owner_user_id: string
          redirect_uris: string[]
          scopes: string[]
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          client_id: string
          client_secret_hash?: string | null
          client_secret_prefix?: string | null
          client_type?: string
          created_at?: string
          description?: string | null
          homepage_url?: string | null
          id?: string
          logo_url?: string | null
          name: string
          owner_user_id: string
          redirect_uris?: string[]
          scopes?: string[]
          status?: string
          updated_at?: string
        }
        Update: {
          client_id?: string
          client_secret_hash?: string | null
          client_secret_prefix?: string | null
          client_type?: string
          created_at?: string
          description?: string | null
          homepage_url?: string | null
          id?: string
          logo_url?: string | null
          name?: string
          owner_user_id?: string
          redirect_uris?: string[]
          scopes?: string[]
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      platform_audit_events: {
        Row: {
          actor_user_id: string | null
          app_id: string | null
          created_at: string
          event: string
          id: string
          metadata: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          actor_user_id?: string | null
          app_id?: string | null
          created_at?: string
          event: string
          id?: string
          metadata?: NonNullable<Json>
        }
        Update: {
          actor_user_id?: string | null
          app_id?: string | null
          created_at?: string
          event?: string
          id?: string
          metadata?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "platform_audit_events_app_id_fkey"
            columns: ["app_id"]
            isOneToOne: false
            referencedRelation: "platform_apps"
            referencedColumns: ["id"]
          },
        ]
      }
      platform_oauth_codes: {
        Row: {
          app_id: string
          code_challenge: string
          code_challenge_method: string
          code_hash: string
          created_at: string
          expires_at: string
          id: string
          redirect_uri: string
          scopes: string[]
          used_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          app_id: string
          code_challenge: string
          code_challenge_method?: string
          code_hash: string
          created_at?: string
          expires_at: string
          id?: string
          redirect_uri: string
          scopes: string[]
          used_at?: string | null
          user_id: string
        }
        Update: {
          app_id?: string
          code_challenge?: string
          code_challenge_method?: string
          code_hash?: string
          created_at?: string
          expires_at?: string
          id?: string
          redirect_uri?: string
          scopes?: string[]
          used_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "platform_oauth_codes_app_id_fkey"
            columns: ["app_id"]
            isOneToOne: false
            referencedRelation: "platform_apps"
            referencedColumns: ["id"]
          },
        ]
      }
      platform_oauth_tokens: {
        Row: {
          access_expires_at: string
          access_token_hash: string
          app_id: string
          created_at: string
          id: string
          refresh_expires_at: string | null
          refresh_token_hash: string | null
          revoked_at: string | null
          revoked_reason: string | null
          scopes: string[]
          token_family_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          access_expires_at: string
          access_token_hash: string
          app_id: string
          created_at?: string
          id?: string
          refresh_expires_at?: string | null
          refresh_token_hash?: string | null
          revoked_at?: string | null
          revoked_reason?: string | null
          scopes: string[]
          token_family_id?: string
          user_id: string
        }
        Update: {
          access_expires_at?: string
          access_token_hash?: string
          app_id?: string
          created_at?: string
          id?: string
          refresh_expires_at?: string | null
          refresh_token_hash?: string | null
          revoked_at?: string | null
          revoked_reason?: string | null
          scopes?: string[]
          token_family_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "platform_oauth_tokens_app_id_fkey"
            columns: ["app_id"]
            isOneToOne: false
            referencedRelation: "platform_apps"
            referencedColumns: ["id"]
          },
        ]
      }
      platform_rate_windows: {
        Row: {
          api_key_id: string
          hit_count: number
          window_start: string
          window_type: string
        }
        ComputedFields: never
        Insert: {
          api_key_id: string
          hit_count?: number
          window_start: string
          window_type: string
        }
        Update: {
          api_key_id?: string
          hit_count?: number
          window_start?: string
          window_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "platform_rate_windows_api_key_id_fkey"
            columns: ["api_key_id"]
            isOneToOne: false
            referencedRelation: "platform_app_api_keys"
            referencedColumns: ["id"]
          },
        ]
      }
      platform_usage_logs: {
        Row: {
          api_key_id: string | null
          app_id: string | null
          created_at: string
          endpoint: string
          http_status: number | null
          id: string
          input_tokens: number | null
          model: string | null
          operation_key: string | null
          output_tokens: number | null
          status: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          api_key_id?: string | null
          app_id?: string | null
          created_at?: string
          endpoint: string
          http_status?: number | null
          id?: string
          input_tokens?: number | null
          model?: string | null
          operation_key?: string | null
          output_tokens?: number | null
          status?: string
          user_id?: string | null
        }
        Update: {
          api_key_id?: string | null
          app_id?: string | null
          created_at?: string
          endpoint?: string
          http_status?: number | null
          id?: string
          input_tokens?: number | null
          model?: string | null
          operation_key?: string | null
          output_tokens?: number | null
          status?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "platform_usage_logs_api_key_id_fkey"
            columns: ["api_key_id"]
            isOneToOne: false
            referencedRelation: "platform_app_api_keys"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "platform_usage_logs_app_id_fkey"
            columns: ["app_id"]
            isOneToOne: false
            referencedRelation: "platform_apps"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          age: number | null
          avatar_url: string | null
          created_at: string
          display_name: string | null
          group_invites: string
          id: string
          language: string
          onboarding_completed: boolean
          phone_e164: string | null
          primary_bot_id: string | null
          referred_by: string | null
          updated_at: string
          user_type: string | null
          username: string | null
        }
        ComputedFields: never
        Insert: {
          age?: number | null
          avatar_url?: string | null
          created_at?: string
          display_name?: string | null
          group_invites?: string
          id: string
          language?: string
          onboarding_completed?: boolean
          phone_e164?: string | null
          primary_bot_id?: string | null
          referred_by?: string | null
          updated_at?: string
          user_type?: string | null
          username?: string | null
        }
        Update: {
          age?: number | null
          avatar_url?: string | null
          created_at?: string
          display_name?: string | null
          group_invites?: string
          id?: string
          language?: string
          onboarding_completed?: boolean
          phone_e164?: string | null
          primary_bot_id?: string | null
          referred_by?: string | null
          updated_at?: string
          user_type?: string | null
          username?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "profiles_primary_bot_id_fkey"
            columns: ["primary_bot_id"]
            isOneToOne: false
            referencedRelation: "bots"
            referencedColumns: ["id"]
          },
        ]
      }
      promo_codes: {
        Row: {
          active: boolean
          code: string
          created_at: string
          duration_days: number
          expires_at: string | null
          max_uses: number | null
          per_user_once: boolean
          starts_at: string | null
          tier: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          code: string
          created_at?: string
          duration_days: number
          expires_at?: string | null
          max_uses?: number | null
          per_user_once?: boolean
          starts_at?: string | null
          tier: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          code?: string
          created_at?: string
          duration_days?: number
          expires_at?: string | null
          max_uses?: number | null
          per_user_once?: boolean
          starts_at?: string | null
          tier?: string
          updated_at?: string
        }
        Relationships: []
      }
      promo_redemptions: {
        Row: {
          code: string
          id: string
          redeemed_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          code: string
          id?: string
          redeemed_at?: string
          user_id: string
        }
        Update: {
          code?: string
          id?: string
          redeemed_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "promo_redemptions_code_fkey"
            columns: ["code"]
            isOneToOne: false
            referencedRelation: "promo_codes"
            referencedColumns: ["code"]
          },
        ]
      }
      provider_api_keys: {
        Row: {
          api_key: string
          cooldown_until: string | null
          created_at: string
          failure_count: number
          id: string
          last_error: string | null
          last_used_at: string | null
          provider: string
          status: string
        }
        ComputedFields: never
        Insert: {
          api_key: string
          cooldown_until?: string | null
          created_at?: string
          failure_count?: number
          id?: string
          last_error?: string | null
          last_used_at?: string | null
          provider: string
          status?: string
        }
        Update: {
          api_key?: string
          cooldown_until?: string | null
          created_at?: string
          failure_count?: number
          id?: string
          last_error?: string | null
          last_used_at?: string | null
          provider?: string
          status?: string
        }
        Relationships: []
      }
      referral_events: {
        Row: {
          amount: number | null
          code: string
          created_at: string
          currency: string | null
          event: string
          id: string
          order_id: string | null
          usd_amount: number | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          amount?: number | null
          code: string
          created_at?: string
          currency?: string | null
          event: string
          id?: string
          order_id?: string | null
          usd_amount?: number | null
          user_id?: string | null
        }
        Update: {
          amount?: number | null
          code?: string
          created_at?: string
          currency?: string | null
          event?: string
          id?: string
          order_id?: string | null
          usd_amount?: number | null
          user_id?: string | null
        }
        Relationships: []
      }
      referral_marketers: {
        Row: {
          code: string
          created_at: string
          owner_id: string | null
          share_percent: number
          telegram_username: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          owner_id?: string | null
          share_percent?: number
          telegram_username?: string
        }
        Update: {
          code?: string
          created_at?: string
          owner_id?: string | null
          share_percent?: number
          telegram_username?: string
        }
        Relationships: []
      }
      subscriptions: {
        Row: {
          created_at: string
          current_period_end: string
          interval: string
          last_order_id: string | null
          plan: string
          provider: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          current_period_end: string
          interval: string
          last_order_id?: string | null
          plan: string
          provider: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          current_period_end?: string
          interval?: string
          last_order_id?: string | null
          plan?: string
          provider?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "subscriptions_last_order_id_fkey"
            columns: ["last_order_id"]
            isOneToOne: false
            referencedRelation: "payment_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      telegram_inbox: {
        Row: {
          chat_id: number | null
          chat_title: string | null
          created_at: string
          doc_id: string
          from_name: string | null
          id: string
          kind: string
          outgoing: boolean
          text: string | null
          update_id: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          chat_id?: number | null
          chat_title?: string | null
          created_at?: string
          doc_id: string
          from_name?: string | null
          id?: string
          kind: string
          outgoing?: boolean
          text?: string | null
          update_id: number
          user_id: string
        }
        Update: {
          chat_id?: number | null
          chat_title?: string | null
          created_at?: string
          doc_id?: string
          from_name?: string | null
          id?: string
          kind?: string
          outgoing?: boolean
          text?: string | null
          update_id?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "telegram_inbox_doc_id_fkey"
            columns: ["doc_id"]
            isOneToOne: false
            referencedRelation: "agent_documents"
            referencedColumns: ["id"]
          },
        ]
      }
      telegram_operators: {
        Row: {
          chat_id: number | null
          created_at: string
          marketer_code: string | null
          role: string
          username: string
        }
        ComputedFields: never
        Insert: {
          chat_id?: number | null
          created_at?: string
          marketer_code?: string | null
          role: string
          username: string
        }
        Update: {
          chat_id?: number | null
          created_at?: string
          marketer_code?: string | null
          role?: string
          username?: string
        }
        Relationships: []
      }
      telephony_settings: {
        Row: {
          key: string
          updated_at: string
          value: string
        }
        ComputedFields: never
        Insert: {
          key: string
          updated_at?: string
          value: string
        }
        Update: {
          key?: string
          updated_at?: string
          value?: string
        }
        Relationships: []
      }
      trial_token_usage: {
        Row: {
          tokens: number
          updated_at: string
          usage_day: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          tokens?: number
          updated_at?: string
          usage_day?: string
          user_id: string
        }
        Update: {
          tokens?: number
          updated_at?: string
          usage_day?: string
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
      user_settings: {
        Row: {
          created_at: string
          language: string
          notifications: NonNullable<Json>
          theme: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          language?: string
          notifications?: NonNullable<Json>
          theme?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          language?: string
          notifications?: NonNullable<Json>
          theme?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      vault_items: {
        Row: {
          ai_usage: string | null
          created_at: string
          detail: string
          expiry: string | null
          holder: string | null
          id: string
          kind: string
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          ai_usage?: string | null
          created_at?: string
          detail?: string
          expiry?: string | null
          holder?: string | null
          id: string
          kind: string
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          ai_usage?: string | null
          created_at?: string
          detail?: string
          expiry?: string | null
          holder?: string | null
          id?: string
          kind?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      wallet_operations: {
        Row: {
          created_at: string
          id: string
          operation_key: string
          request_hash: string
          result: Json | null
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          operation_key: string
          request_hash: string
          result?: Json | null
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          operation_key?: string
          request_hash?: string
          result?: Json | null
          status?: string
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
      add_people_bot: {
        Args: { p_bot: string; p_thread: string }
        Returns: undefined
      }
      add_people_member: {
        Args: { p_thread: string; p_username: string }
        Returns: undefined
      }
      agent_usage_status: { Args: Record<PropertyKey, never>; Returns: Json }
      begin_card_trial: {
        Args: {
          p_amount: number
          p_interval: string
          p_order: string
          p_tier: string
          p_user: string
        }
        Returns: boolean
      }
      can_add_to_group: {
        Args: { p_adder: string; p_target: string }
        Returns: boolean
      }
      can_send_people: { Args: { _thread: string }; Returns: boolean }
      cancel_my_card_billing: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      charge_agent_usage: {
        Args: { p_operation_key: string; p_user_id: string }
        Returns: Json
      }
      claim_agent_browser: {
        Args: { p_bot: string; p_token: string; p_user: string }
        Returns: {
          bot_id: string
          browser_use_profile_id: string | null
          context_id: string | null
          created_at: string
          hyperbrowser_profile_id: string | null
          hyperbrowser_profiles: NonNullable<Json>
          id: string
          lease_token: string | null
          lease_until: string | null
          project_id: string | null
          session_connect_url: string | null
          session_expires_at: string | null
          session_id: string | null
          session_key_id: string | null
          session_live_url: string | null
          session_provider: string | null
          updated_at: string
          user_id: string
        }[]
        SetofOptions: {
          from: "*"
          to: "agent_browser_contexts"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      claim_agent_routines: {
        Args: Record<PropertyKey, never>
        Returns: {
          active: boolean
          conversation_id: string
          created_at: string
          goal: string
          id: string
          interval_hours: number
          interval_minutes: number | null
          last_error: string | null
          last_result: string | null
          lease_until: string | null
          next_run_at: string
          schedule_anchor_at: string | null
          title: string
          updated_at: string
          user_id: string
        }[]
        SetofOptions: {
          from: "*"
          to: "agent_routines"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      claim_agent_run: {
        Args: { p_id: string; p_lease_ms: number; p_user: string }
        Returns: {
          attempts: number
          bot_id: string | null
          conversation_id: string
          created_at: string
          cursor_at: string
          error: string | null
          id: string
          lease_until: string | null
          state: Json | null
          status: string
          time_zone: string | null
          updated_at: string
          user_id: string
        }[]
        SetofOptions: {
          from: "*"
          to: "agent_runs"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      claim_due_card_charges: {
        Args: Record<PropertyKey, never>
        Returns: {
          card_agreement_id: string | null
          card_masked: string | null
          card_token: string | null
          check_order_id: string | null
          created_at: string
          failures: number
          interval: string
          last_error: string | null
          next_charge_at: string | null
          status: string
          tier: string
          updated_at: string
          user_id: string
        }[]
        SetofOptions: {
          from: "*"
          to: "card_billing"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      cleanup_account_data: { Args: { p_user: string }; Returns: undefined }
      complete_onboarding: {
        Args: {
          p_age: number
          p_avatar: string
          p_bot_name: string
          p_description: string
          p_instructions: string
          p_look: Json
          p_name: string
          p_type: string
        }
        Returns: string
      }
      consume_channel_pairing: {
        Args: {
          p_external_user: string
          p_platform: string
          p_token_hash: string
        }
        Returns: string
      }
      create_gift_card_order: {
        Args: {
          p_amount: number
          p_code: string
          p_currency: string
          p_interval: string
          p_method: string
          p_order: string
          p_provider: string
          p_tier: string
          p_usd: number
          p_user: string
        }
        Returns: {
          code: string
          created_at: string
          id: string
          interval: string
          order_id: string
          purchaser_id: string
          redeemed_at: string | null
          redeemed_by: string | null
          status: string
          tier: string
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "gift_cards"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      create_kashier_promotional_order: {
        Args: {
          p_full_egp: number
          p_full_usd: number
          p_interval: string
          p_method: string
          p_order: string
          p_tier: string
          p_user: string
        }
        Returns: {
          amount: number
          checkout_ref: string | null
          created_at: string
          currency: string
          discount_percent: number
          id: string
          interval: string
          method: string | null
          provider: string
          provider_ref: string | null
          purpose: string
          status: string
          tier: string
          updated_at: string
          usd_amount: number | null
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "payment_orders"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      create_people_group: {
        Args: { p_bot_ids: string[]; p_name: string; p_usernames: string[] }
        Returns: string
      }
      delete_people_thread_for_all: {
        Args: { p_thread: string }
        Returns: undefined
      }
      edit_people_message: {
        Args: { p_content: string; p_delete?: boolean; p_message: string }
        Returns: {
          bot_id: string | null
          content: string
          created_at: string
          deleted_at: string | null
          edited_at: string | null
          id: string
          sender_id: string | null
          thread_id: string
        }
        SetofOptions: {
          from: "*"
          to: "people_messages"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      ensure_agent_trial: { Args: { p_user_id: string }; Returns: string }
      ensure_my_agent_trial: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      finish_agent_job: {
        Args: {
          p_id: string
          p_metadata: Json
          p_text: string
          p_waiting: boolean
        }
        Returns: boolean
      }
      finish_card_charge: {
        Args: { p_error: string; p_ok: boolean; p_user: string }
        Returns: undefined
      }
      finish_routine_run: {
        Args: {
          p_metadata: Json
          p_next: string
          p_run: string
          p_text: string
          p_waiting: boolean
        }
        Returns: boolean
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_people_group_manager: { Args: { p_thread: string }; Returns: boolean }
      is_people_member: { Args: { _thread: string }; Returns: boolean }
      join_people_invite: { Args: { p_token: string }; Returns: string }
      join_people_public_group: { Args: { p_username: string }; Returns: Json }
      leave_people_thread: { Args: { p_thread: string }; Returns: undefined }
      mark_people_read: {
        Args: { p_thread: string; p_until: string }
        Returns: undefined
      }
      my_card_billing: { Args: Record<PropertyKey, never>; Returns: Json }
      my_device_sessions: {
        Args: Record<PropertyKey, never>
        Returns: {
          created_at: string
          id: string
          is_current: boolean
          last_active_at: string
          user_agent: string
        }[]
      }
      my_people_threads: { Args: Record<PropertyKey, never>; Returns: Json }
      my_referral_summary: { Args: Record<PropertyKey, never>; Returns: Json }
      my_trial_tokens_today: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      open_bot_thread: {
        Args: { p_bot: string }
        Returns: {
          bot_id: string | null
          created_at: string
          group_id: string | null
          id: string
          is_hidden: boolean
          stop_requested_at: string | null
          title: string | null
          updated_at: string
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "conversations"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      open_direct_thread: { Args: { p_username: string }; Returns: string }
      people_group_invite: {
        Args: { p_reset?: boolean; p_thread: string }
        Returns: string
      }
      people_media_allowed: {
        Args: { _name: string; _send: boolean }
        Returns: boolean
      }
      people_read_state: {
        Args: { p_thread: string }
        Returns: {
          last_read_at: string
          user_id: string
        }[]
      }
      people_thread_info: { Args: { p_thread: string }; Returns: Json }
      people_unread_counts: {
        Args: Record<PropertyKey, never>
        Returns: {
          thread_id: string
          unread_count: number
        }[]
      }
      platform_touch_key_limits: { Args: { p_key_id: string }; Returns: Json }
      platform_user_entitlement: { Args: { p_user_id: string }; Returns: Json }
      preview_people_invite: { Args: { p_token: string }; Returns: Json }
      preview_people_public_group: {
        Args: { p_username: string }
        Returns: Json
      }
      read_agentsky_api_key: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      read_channel_credential: { Args: { p_name: string }; Returns: string }
      read_kashier_credentials: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      read_runtime_credential: { Args: { p_name: string }; Returns: string }
      read_telegram_bot_token: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      record_trial_tokens: {
        Args: { p_tokens: number; p_user: string }
        Returns: undefined
      }
      redeem_gift_card: { Args: { p_code: string }; Returns: Json }
      remove_people_bot: {
        Args: { p_bot: string; p_thread: string }
        Returns: undefined
      }
      remove_people_member: {
        Args: { p_thread: string; p_user: string }
        Returns: undefined
      }
      reserve_agentphone_call: {
        Args: {
          p_bot: string
          p_call: string
          p_conversation: string
          p_goal: string
          p_to: string
          p_user: string
        }
        Returns: string
      }
      reserve_free_video_call_minute: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      review_people_join_request: {
        Args: { p_approve: boolean; p_thread: string; p_user: string }
        Returns: undefined
      }
      save_bot_group: {
        Args: {
          p_category?: string
          p_coordinator: string
          p_id?: string
          p_members: string[]
          p_name: string
        }
        Returns: {
          avatar_url: string | null
          category: string
          coordinator_id: string | null
          created_at: string
          description: string | null
          id: string
          name: string
          owner_id: string
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "bot_groups"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      save_wallet_once: {
        Args: { p_user: string; p_wallet: Json }
        Returns: Json
      }
      search_people: {
        Args: { p_query: string }
        Returns: {
          avatar_url: string
          display_name: string
          id: string
          username: string
        }[]
      }
      set_people_member_role: {
        Args: { p_role: string; p_thread: string; p_user: string }
        Returns: undefined
      }
      settle_payment_order: {
        Args: { p_order: string; p_ref: string }
        Returns: boolean
      }
      start_card_trial: {
        Args: {
          p_agreement: string
          p_masked: string
          p_order: string
          p_token: string
        }
        Returns: boolean
      }
      store_agentsky_api_key: { Args: { p_key: string }; Returns: undefined }
      store_channel_credential: {
        Args: { p_name: string; p_value: string }
        Returns: undefined
      }
      store_runtime_credential: {
        Args: { p_name: string; p_value: string }
        Returns: undefined
      }
      store_telegram_bot_token: {
        Args: { p_token: string }
        Returns: undefined
      }
      subscription_discount: {
        Args: { p_interval: string; p_user: string }
        Returns: number
      }
      tg_notify: {
        Args: { p_chat_id: number; p_text: string }
        Returns: undefined
      }
      tg_notify_role: {
        Args: { p_code: string; p_role: string; p_text: string }
        Returns: undefined
      }
      update_people_group: {
        Args: {
          p_avatar: string
          p_description: string
          p_name: string
          p_thread: string
        }
        Returns: undefined
      }
      update_people_group_controls: {
        Args: {
          p_add_members_locked: boolean
          p_avatar: string
          p_join_requires_approval: boolean
          p_name: string
          p_thread: string
          p_username: string
        }
        Returns: undefined
      }
      wallet_encryption_key: { Args: { p_candidate: string }; Returns: string }
    }
    Enums: {
      app_role: "admin" | "user"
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
      app_role: ["admin", "user"],
    },
  },
} as const
