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
      admin_settings: {
        Row: {
          id: string
          key: string
          updated_at: string
          value: string
        }
        Insert: {
          id?: string
          key: string
          updated_at?: string
          value: string
        }
        Update: {
          id?: string
          key?: string
          updated_at?: string
          value?: string
        }
        Relationships: []
      }
      bookings: {
        Row: {
          ad_content: string | null
          ad_image_url: string | null
          amount: number
          business_id: string
          commission: number
          completed_at: string | null
          created_at: string
          disputed_at: string | null
          escrow_released: boolean
          ggd_ad_id: string | null
          ggd_published: boolean
          group_id: string
          id: string
          payment_method: string
          paystack_ref: string | null
          paystack_status: string | null
          posted_proof_link: string | null
          promoter_id: string
          proof_url: string | null
          status: string
          updated_at: string
        }
        Insert: {
          ad_content?: string | null
          ad_image_url?: string | null
          amount?: number
          business_id: string
          commission?: number
          completed_at?: string | null
          created_at?: string
          disputed_at?: string | null
          escrow_released?: boolean
          ggd_ad_id?: string | null
          ggd_published?: boolean
          group_id: string
          id?: string
          payment_method?: string
          paystack_ref?: string | null
          paystack_status?: string | null
          posted_proof_link?: string | null
          promoter_id: string
          proof_url?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          ad_content?: string | null
          ad_image_url?: string | null
          amount?: number
          business_id?: string
          commission?: number
          completed_at?: string | null
          created_at?: string
          disputed_at?: string | null
          escrow_released?: boolean
          ggd_ad_id?: string | null
          ggd_published?: boolean
          group_id?: string
          id?: string
          payment_method?: string
          paystack_ref?: string | null
          paystack_status?: string | null
          posted_proof_link?: string | null
          promoter_id?: string
          proof_url?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "bookings_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "promoter_groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_promoter_id_fkey"
            columns: ["promoter_id"]
            isOneToOne: false
            referencedRelation: "promoter_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      categories: {
        Row: {
          created_at: string
          description: string | null
          icon: string | null
          id: string
          name: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          icon?: string | null
          id?: string
          name: string
        }
        Update: {
          created_at?: string
          description?: string | null
          icon?: string | null
          id?: string
          name?: string
        }
        Relationships: []
      }
      conversations: {
        Row: {
          buyer_id: string
          created_at: string
          id: string
          listing_id: string | null
          seller_id: string
          updated_at: string
        }
        Insert: {
          buyer_id: string
          created_at?: string
          id?: string
          listing_id?: string | null
          seller_id: string
          updated_at?: string
        }
        Update: {
          buyer_id?: string
          created_at?: string
          id?: string
          listing_id?: string | null
          seller_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      credit_transactions: {
        Row: {
          amount: number
          created_at: string
          description: string | null
          id: string
          type: string
          user_id: string
        }
        Insert: {
          amount: number
          created_at?: string
          description?: string | null
          id?: string
          type: string
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          description?: string | null
          id?: string
          type?: string
          user_id?: string
        }
        Relationships: []
      }
      daily_logins: {
        Row: {
          credits_earned: number
          id: string
          login_date: string
          user_id: string
        }
        Insert: {
          credits_earned?: number
          id?: string
          login_date?: string
          user_id: string
        }
        Update: {
          credits_earned?: number
          id?: string
          login_date?: string
          user_id?: string
        }
        Relationships: []
      }
      messages: {
        Row: {
          content: string
          conversation_id: string
          created_at: string
          id: string
          is_read: boolean
          sender_id: string
        }
        Insert: {
          content: string
          conversation_id: string
          created_at?: string
          id?: string
          is_read?: boolean
          sender_id: string
        }
        Update: {
          content?: string
          conversation_id?: string
          created_at?: string
          id?: string
          is_read?: boolean
          sender_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      niche_tags: {
        Row: {
          created_at: string
          id: string
          name: string
          slug: string
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
          slug: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          slug?: string
        }
        Relationships: []
      }
      notifications: {
        Row: {
          created_at: string
          id: string
          is_read: boolean
          link: string | null
          message: string
          title: string
          type: string
          user_id: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          is_read?: boolean
          link?: string | null
          message: string
          title: string
          type?: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          is_read?: boolean
          link?: string | null
          message?: string
          title?: string
          type?: string
          user_id?: string | null
        }
        Relationships: []
      }
      platform_ads: {
        Row: {
          created_at: string
          credit_cost: number
          description: string | null
          duration_days: number
          expires_at: string | null
          ggd_ad_id: string | null
          id: string
          image_url: string | null
          published_at: string | null
          status: string
          target_url: string
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          credit_cost?: number
          description?: string | null
          duration_days?: number
          expires_at?: string | null
          ggd_ad_id?: string | null
          id?: string
          image_url?: string | null
          published_at?: string | null
          status?: string
          target_url: string
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          credit_cost?: number
          description?: string | null
          duration_days?: number
          expires_at?: string | null
          ggd_ad_id?: string | null
          id?: string
          image_url?: string | null
          published_at?: string | null
          status?: string
          target_url?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          business_name: string | null
          created_at: string
          credit_balance: number
          full_name: string | null
          id: string
          is_promoter: boolean
          phone: string | null
          updated_at: string
          user_type: string
          username: string | null
          wallet_balance: number
        }
        Insert: {
          avatar_url?: string | null
          business_name?: string | null
          created_at?: string
          credit_balance?: number
          full_name?: string | null
          id: string
          is_promoter?: boolean
          phone?: string | null
          updated_at?: string
          user_type?: string
          username?: string | null
          wallet_balance?: number
        }
        Update: {
          avatar_url?: string | null
          business_name?: string | null
          created_at?: string
          credit_balance?: number
          full_name?: string | null
          id?: string
          is_promoter?: boolean
          phone?: string | null
          updated_at?: string
          user_type?: string
          username?: string | null
          wallet_balance?: number
        }
        Relationships: []
      }
      promoter_groups: {
        Row: {
          avg_replies: number
          avg_views: number
          created_at: string
          group_link: string | null
          group_name: string
          id: string
          is_active: boolean
          members_count: number
          niche: string
          price_per_post: number
          promoter_id: string
          proof_screenshots: string[] | null
          tags: string[] | null
          updated_at: string
        }
        Insert: {
          avg_replies?: number
          avg_views?: number
          created_at?: string
          group_link?: string | null
          group_name: string
          id?: string
          is_active?: boolean
          members_count?: number
          niche: string
          price_per_post?: number
          promoter_id: string
          proof_screenshots?: string[] | null
          tags?: string[] | null
          updated_at?: string
        }
        Update: {
          avg_replies?: number
          avg_views?: number
          created_at?: string
          group_link?: string | null
          group_name?: string
          id?: string
          is_active?: boolean
          members_count?: number
          niche?: string
          price_per_post?: number
          promoter_id?: string
          proof_screenshots?: string[] | null
          tags?: string[] | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "promoter_groups_promoter_id_fkey"
            columns: ["promoter_id"]
            isOneToOne: false
            referencedRelation: "promoter_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      promoter_profiles: {
        Row: {
          account_name: string | null
          availability_days: string[] | null
          availability_times: string | null
          avg_rating: number
          bank_account: string | null
          bank_name: string | null
          banned_at: string | null
          banned_reason: string | null
          bio: string | null
          brand_name: string
          created_at: string
          engagement_score: string
          featured_until: string | null
          id: string
          is_banned: boolean
          is_featured: boolean
          is_verified: boolean
          paystack_public_key: string | null
          paystack_subaccount_code: string | null
          total_orders: number
          updated_at: string
          user_id: string
          verification_status: string
          whatsapp_contact: string
        }
        Insert: {
          account_name?: string | null
          availability_days?: string[] | null
          availability_times?: string | null
          avg_rating?: number
          bank_account?: string | null
          bank_name?: string | null
          banned_at?: string | null
          banned_reason?: string | null
          bio?: string | null
          brand_name: string
          created_at?: string
          engagement_score?: string
          featured_until?: string | null
          id?: string
          is_banned?: boolean
          is_featured?: boolean
          is_verified?: boolean
          paystack_public_key?: string | null
          paystack_subaccount_code?: string | null
          total_orders?: number
          updated_at?: string
          user_id: string
          verification_status?: string
          whatsapp_contact: string
        }
        Update: {
          account_name?: string | null
          availability_days?: string[] | null
          availability_times?: string | null
          avg_rating?: number
          bank_account?: string | null
          bank_name?: string | null
          banned_at?: string | null
          banned_reason?: string | null
          bio?: string | null
          brand_name?: string
          created_at?: string
          engagement_score?: string
          featured_until?: string | null
          id?: string
          is_banned?: boolean
          is_featured?: boolean
          is_verified?: boolean
          paystack_public_key?: string | null
          paystack_subaccount_code?: string | null
          total_orders?: number
          updated_at?: string
          user_id?: string
          verification_status?: string
          whatsapp_contact?: string
        }
        Relationships: []
      }
      promoter_subscriptions: {
        Row: {
          created_at: string
          expires_at: string | null
          id: string
          paystack_customer_code: string | null
          paystack_subscription_code: string | null
          plan_id: string
          promoter_user_id: string
          started_at: string | null
          status: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          expires_at?: string | null
          id?: string
          paystack_customer_code?: string | null
          paystack_subscription_code?: string | null
          plan_id: string
          promoter_user_id: string
          started_at?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          expires_at?: string | null
          id?: string
          paystack_customer_code?: string | null
          paystack_subscription_code?: string | null
          plan_id?: string
          promoter_user_id?: string
          started_at?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "promoter_subscriptions_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "subscription_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      promotion_templates: {
        Row: {
          category: string
          content: string
          created_at: string
          id: string
          is_active: boolean
          title: string
          updated_at: string
        }
        Insert: {
          category: string
          content: string
          created_at?: string
          id?: string
          is_active?: boolean
          title: string
          updated_at?: string
        }
        Update: {
          category?: string
          content?: string
          created_at?: string
          id?: string
          is_active?: boolean
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      reviews: {
        Row: {
          booking_id: string
          business_id: string
          comment: string | null
          created_at: string
          id: string
          promoter_id: string
          rating: number
        }
        Insert: {
          booking_id: string
          business_id: string
          comment?: string | null
          created_at?: string
          id?: string
          promoter_id: string
          rating: number
        }
        Update: {
          booking_id?: string
          business_id?: string
          comment?: string | null
          created_at?: string
          id?: string
          promoter_id?: string
          rating?: number
        }
        Relationships: [
          {
            foreignKeyName: "reviews_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reviews_promoter_id_fkey"
            columns: ["promoter_id"]
            isOneToOne: false
            referencedRelation: "promoter_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      sliders: {
        Row: {
          created_at: string
          created_by: string
          credit_cost: number
          description: string | null
          expires_at: string | null
          id: string
          image_url: string
          is_active: boolean
          is_admin_created: boolean
          link: string | null
          sort_order: number
          title: string
        }
        Insert: {
          created_at?: string
          created_by: string
          credit_cost?: number
          description?: string | null
          expires_at?: string | null
          id?: string
          image_url: string
          is_active?: boolean
          is_admin_created?: boolean
          link?: string | null
          sort_order?: number
          title: string
        }
        Update: {
          created_at?: string
          created_by?: string
          credit_cost?: number
          description?: string | null
          expires_at?: string | null
          id?: string
          image_url?: string
          is_active?: boolean
          is_admin_created?: boolean
          link?: string | null
          sort_order?: number
          title?: string
        }
        Relationships: []
      }
      subscription_plans: {
        Row: {
          created_at: string
          features: Json
          id: string
          interval: string
          is_active: boolean
          name: string
          paystack_plan_code: string | null
          price_ngn: number
          updated_at: string
        }
        Insert: {
          created_at?: string
          features?: Json
          id?: string
          interval: string
          is_active?: boolean
          name: string
          paystack_plan_code?: string | null
          price_ngn: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          features?: Json
          id?: string
          interval?: string
          is_active?: boolean
          name?: string
          paystack_plan_code?: string | null
          price_ngn?: number
          updated_at?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      withdrawal_requests: {
        Row: {
          account_name: string
          account_number: string
          admin_note: string | null
          amount: number
          bank_name: string
          created_at: string
          id: string
          processed_at: string | null
          promoter_user_id: string
          status: string
          updated_at: string
        }
        Insert: {
          account_name: string
          account_number: string
          admin_note?: string | null
          amount: number
          bank_name: string
          created_at?: string
          id?: string
          processed_at?: string | null
          promoter_user_id: string
          status?: string
          updated_at?: string
        }
        Update: {
          account_name?: string
          account_number?: string
          admin_note?: string | null
          amount?: number
          bank_name?: string
          created_at?: string
          id?: string
          processed_at?: string | null
          promoter_user_id?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "user" | "promoter"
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
      app_role: ["admin", "user", "promoter"],
    },
  },
} as const
