export type Json = string | number | boolean | null | { [key: string]: Json } | Json[];

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          full_name: string | null;
          phone: string | null;
          timezone: string | null;
          currency: string | null;
          date_format: string | null;
          language: string | null;
          avatar_url: string | null;
          two_factor_enabled: boolean;
          created_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["profiles"]["Row"]> & { id: string };
        Update: Partial<Database["public"]["Tables"]["profiles"]["Row"]>;
        Relationships: [];
      };
      notification_settings: {
        Row: {
          user_id: string;
          email: boolean;
          push: boolean;
          weekly_summary: boolean;
          budget_alerts: boolean;
          goal_reminders: boolean;
          product_updates: boolean;
        };
        Insert: Partial<Database["public"]["Tables"]["notification_settings"]["Row"]> & {
          user_id: string;
        };
        Update: Partial<Database["public"]["Tables"]["notification_settings"]["Row"]>;
        Relationships: [];
      };
      transactions: {
        Row: {
          id: string;
          user_id: string;
          occurred_at: string;
          amount: number;
          name: string;
          method: string;
          category: string;
          status: string;
          asset_id: string | null;
          include_in_budget: boolean;
          transfer_group_id: string | null;
          created_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["transactions"]["Row"]> & {
          user_id: string;
          occurred_at: string;
          amount: number;
          name: string;
          method: string;
          category: string;
        };
        Update: Partial<Database["public"]["Tables"]["transactions"]["Row"]>;
        Relationships: [
          {
            foreignKeyName: "transactions_asset_id_fkey";
            columns: ["asset_id"];
            isOneToOne: false;
            referencedRelation: "assets";
            referencedColumns: ["id"];
          },
        ];
      };
      budget_categories: {
        Row: {
          id: string;
          user_id: string;
          name: string;
          description: string | null;
          monthly_limit: number;
          spent: number;
          created_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["budget_categories"]["Row"]> & {
          user_id: string;
          name: string;
          monthly_limit: number;
        };
        Update: Partial<Database["public"]["Tables"]["budget_categories"]["Row"]>;
        Relationships: [];
      };
      assets: {
        Row: {
          id: string;
          user_id: string;
          name: string;
          category: string;
          account: string | null;
          balance: number;
          currency: string;
          change_percent: number;
          created_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["assets"]["Row"]> & {
          user_id: string;
          name: string;
          category: string;
          balance: number;
        };
        Update: Partial<Database["public"]["Tables"]["assets"]["Row"]>;
        Relationships: [];
      };
      goals: {
        Row: {
          id: string;
          user_id: string;
          name: string;
          category: string;
          kind: string;
          unit: string | null;
          target: number;
          current: number;
          target_date: string;
          area: string | null;
          start_date: string | null;
          description: string | null;
          notes: string | null;
          priority: "high" | "medium" | "low";
          status: "active" | "paused" | "completed" | "dropped";
          auto_source: "checkin" | "weekly_review" | "monthly_review" | null;
          created_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["goals"]["Row"]> & {
          user_id: string;
          name: string;
          category: string;
          kind: string;
          target: number;
          target_date: string;
        };
        Update: Partial<Database["public"]["Tables"]["goals"]["Row"]>;
        Relationships: [];
      };
      goal_contributions: {
        Row: {
          id: string;
          user_id: string;
          goal_id: string;
          amount: number;
          occurred_at: string;
          schedule_log_id: string | null;
          type: "contribution" | "return" | "withdrawal";
          source: string | null;
          created_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["goal_contributions"]["Row"]> & {
          user_id: string;
          goal_id: string;
          amount: number;
        };
        Update: Partial<Database["public"]["Tables"]["goal_contributions"]["Row"]>;
        Relationships: [];
      };
      schedule_items: {
        Row: {
          id: string;
          user_id: string;
          day_of_week: string;
          start_time: string;
          end_time: string;
          title: string;
          sub: string | null;
          category: string;
          date: string | null;
          starts_on: string | null;
          ends_on: string | null;
          rescheduled_from: string | null;
          goal_id: string | null;
          goal_amount: number;
          is_flexible: boolean;
          created_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["schedule_items"]["Row"]> & {
          user_id: string;
          day_of_week: string;
          start_time: string;
          end_time: string;
          title: string;
        };
        Update: Partial<Database["public"]["Tables"]["schedule_items"]["Row"]>;
        Relationships: [];
      };
      schedule_day_notes: {
        Row: {
          user_id: string;
          day_of_week: string;
          note: string;
        };
        Insert: Partial<Database["public"]["Tables"]["schedule_day_notes"]["Row"]> & {
          user_id: string;
          day_of_week: string;
          note: string;
        };
        Update: Partial<Database["public"]["Tables"]["schedule_day_notes"]["Row"]>;
        Relationships: [];
      };
      goal_milestones: {
        Row: {
          id: string;
          user_id: string;
          goal_id: string;
          title: string;
          due_date: string | null;
          done_at: string | null;
          sort_order: number;
          created_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["goal_milestones"]["Row"]> & {
          user_id: string;
          goal_id: string;
          title: string;
        };
        Update: Partial<Database["public"]["Tables"]["goal_milestones"]["Row"]>;
        Relationships: [];
      };
      daily_checkins: {
        Row: {
          user_id: string;
          date: string;
          mood: number | null;
          energy: number | null;
          stress: number | null;
          slept_by_11: boolean | null;
          habits: Record<string, boolean>;
          went_well: string | null;
          on_mind: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["daily_checkins"]["Row"]> & {
          user_id: string;
          date: string;
        };
        Update: Partial<Database["public"]["Tables"]["daily_checkins"]["Row"]>;
        Relationships: [];
      };
      reviews: {
        Row: {
          id: string;
          user_id: string;
          period: "week" | "month" | "quarter" | "year";
          period_start: string;
          rating: number | null;
          accomplished: string | null;
          missed: string | null;
          learned: string | null;
          neglected: string | null;
          change_next: string | null;
          worries: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["reviews"]["Row"]> & {
          user_id: string;
          period: "week" | "month" | "quarter" | "year";
          period_start: string;
        };
        Update: Partial<Database["public"]["Tables"]["reviews"]["Row"]>;
        Relationships: [];
      };
      life_area_settings: {
        Row: {
          user_id: string;
          area: string;
          priority: "high" | "medium" | "low" | "paused";
          updated_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["life_area_settings"]["Row"]> & {
          user_id: string;
          area: string;
          priority: "high" | "medium" | "low" | "paused";
        };
        Update: Partial<Database["public"]["Tables"]["life_area_settings"]["Row"]>;
        Relationships: [];
      };
      schedule_logs: {
        Row: {
          id: string;
          user_id: string;
          item_id: string;
          date: string;
          status: "done" | "missed" | "skipped" | "rescheduled";
          moved_item_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["schedule_logs"]["Row"]> & {
          user_id: string;
          item_id: string;
          date: string;
          status: "done" | "missed" | "skipped" | "rescheduled";
        };
        Update: Partial<Database["public"]["Tables"]["schedule_logs"]["Row"]>;
        Relationships: [];
      };
      todo_lists: {
        Row: {
          id: string;
          user_id: string;
          name: string;
          created_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["todo_lists"]["Row"]> & {
          user_id: string;
          name: string;
        };
        Update: Partial<Database["public"]["Tables"]["todo_lists"]["Row"]>;
        Relationships: [];
      };
      todo_items: {
        Row: {
          id: string;
          user_id: string;
          list_id: string;
          parent_id: string | null;
          title: string;
          is_done: boolean;
          remind_at: string | null;
          reminder_sent: boolean;
          priority: "high" | "medium" | "none";
          sort_order: number;
          created_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["todo_items"]["Row"]> & {
          user_id: string;
          list_id: string;
          title: string;
        };
        Update: Partial<Database["public"]["Tables"]["todo_items"]["Row"]>;
        Relationships: [
          {
            foreignKeyName: "todo_items_list_id_fkey";
            columns: ["list_id"];
            isOneToOne: false;
            referencedRelation: "todo_lists";
            referencedColumns: ["id"];
          },
        ];
      };
      push_subscriptions: {
        Row: {
          id: string;
          user_id: string;
          endpoint: string;
          p256dh: string;
          auth: string;
          created_at: string;
        };
        Insert: Partial<Database["public"]["Tables"]["push_subscriptions"]["Row"]> & {
          user_id: string;
          endpoint: string;
          p256dh: string;
          auth: string;
        };
        Update: Partial<Database["public"]["Tables"]["push_subscriptions"]["Row"]>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      add_transaction_and_adjust_asset: {
        Args: {
          p_user_id: string;
          p_asset_id: string;
          p_name: string;
          p_method: string;
          p_category: string;
          p_amount: number;
          p_occurred_at: string;
          p_include_in_budget?: boolean;
        };
        Returns: Database["public"]["Tables"]["transactions"]["Row"];
      };
      delete_transaction_and_adjust_asset: {
        Args: {
          p_transaction_id: string;
          p_user_id: string;
        };
        Returns: void;
      };
      transfer_between_assets: {
        Args: {
          p_user_id: string;
          p_from_asset_id: string;
          p_to_asset_id: string;
          p_from_amount: number;
          p_to_amount: number;
          p_from_name: string;
          p_to_name: string;
          p_occurred_at: string;
        };
        Returns: Database["public"]["Tables"]["transactions"]["Row"][];
      };
      delete_transfer_and_adjust_assets: {
        Args: {
          p_transfer_group_id: string;
          p_user_id: string;
        };
        Returns: void;
      };
      add_goal_contribution: {
        Args: {
          p_user_id: string;
          p_goal_id: string;
          p_amount: number;
          p_occurred_at?: string;
          p_type?: "contribution" | "return" | "withdrawal";
        };
        Returns: Database["public"]["Tables"]["goal_contributions"]["Row"];
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
