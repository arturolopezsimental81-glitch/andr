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
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      achievements: {
        Row: {
          active: boolean | null
          category: string
          created_at: string
          description: string | null
          icon: string | null
          id: string
          key: string
          points: number | null
          requirement_type: string
          requirement_unit: string | null
          requirement_value: number
          title: string
        }
        Insert: {
          active?: boolean | null
          category: string
          created_at?: string
          description?: string | null
          icon?: string | null
          id?: string
          key: string
          points?: number | null
          requirement_type: string
          requirement_unit?: string | null
          requirement_value: number
          title: string
        }
        Update: {
          active?: boolean | null
          category?: string
          created_at?: string
          description?: string | null
          icon?: string | null
          id?: string
          key?: string
          points?: number | null
          requirement_type?: string
          requirement_unit?: string | null
          requirement_value?: number
          title?: string
        }
        Relationships: []
      }
      completed_sessions: {
        Row: {
          completed_at: string
          created_at: string
          exercises: Json | null
          id: string
          program_id: string | null
          started_at: string
          user_id: string
          workout_id: string
        }
        Insert: {
          completed_at?: string
          created_at?: string
          exercises?: Json | null
          id?: string
          program_id?: string | null
          started_at: string
          user_id: string
          workout_id: string
        }
        Update: {
          completed_at?: string
          created_at?: string
          exercises?: Json | null
          id?: string
          program_id?: string | null
          started_at?: string
          user_id?: string
          workout_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "completed_sessions_program_id_fkey"
            columns: ["program_id"]
            isOneToOne: false
            referencedRelation: "programs"
            referencedColumns: ["id"]
          },
        ]
      }
      custom_exercises: {
        Row: {
          created_at: string
          equipment: string | null
          id: string
          muscle_group: Database["public"]["Enums"]["muscle_group"]
          name: string
          user_id: string
        }
        Insert: {
          created_at?: string
          equipment?: string | null
          id?: string
          muscle_group: Database["public"]["Enums"]["muscle_group"]
          name: string
          user_id: string
        }
        Update: {
          created_at?: string
          equipment?: string | null
          id?: string
          muscle_group?: Database["public"]["Enums"]["muscle_group"]
          name?: string
          user_id?: string
        }
        Relationships: []
      }
      custom_foods: {
        Row: {
          calories: number
          carbs: number
          category: Database["public"]["Enums"]["food_category"] | null
          created_at: string
          fat: number
          id: string
          name: string
          protein: number
          serving_size: string
          user_id: string
        }
        Insert: {
          calories: number
          carbs: number
          category?: Database["public"]["Enums"]["food_category"] | null
          created_at?: string
          fat: number
          id?: string
          name: string
          protein: number
          serving_size: string
          user_id: string
        }
        Update: {
          calories?: number
          carbs?: number
          category?: Database["public"]["Enums"]["food_category"] | null
          created_at?: string
          fat?: number
          id?: string
          name?: string
          protein?: number
          serving_size?: string
          user_id?: string
        }
        Relationships: []
      }
      exercise_prs: {
        Row: {
          achieved_at: string
          best_reps: number | null
          best_volume: number | null
          best_weight: number | null
          exercise_id: string
          exercise_name: string
          id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          achieved_at?: string
          best_reps?: number | null
          best_volume?: number | null
          best_weight?: number | null
          exercise_id: string
          exercise_name: string
          id?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          achieved_at?: string
          best_reps?: number | null
          best_volume?: number | null
          best_weight?: number | null
          exercise_id?: string
          exercise_name?: string
          id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      meal_entries: {
        Row: {
          created_at: string
          date: string
          food_id: string
          id: string
          meal_type: Database["public"]["Enums"]["meal_type"]
          quantity: number | null
          user_id: string
        }
        Insert: {
          created_at?: string
          date?: string
          food_id: string
          id?: string
          meal_type: Database["public"]["Enums"]["meal_type"]
          quantity?: number | null
          user_id: string
        }
        Update: {
          created_at?: string
          date?: string
          food_id?: string
          id?: string
          meal_type?: Database["public"]["Enums"]["meal_type"]
          quantity?: number | null
          user_id?: string
        }
        Relationships: []
      }
      nutrition_targets: {
        Row: {
          calories: number | null
          carbs: number | null
          fat: number | null
          id: string
          protein: number | null
          updated_at: string
          user_id: string
        }
        Insert: {
          calories?: number | null
          carbs?: number | null
          fat?: number | null
          id?: string
          protein?: number | null
          updated_at?: string
          user_id: string
        }
        Update: {
          calories?: number | null
          carbs?: number | null
          fat?: number | null
          id?: string
          protein?: number | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          age: number | null
          avatar_url: string | null
          created_at: string
          email: string
          experience: Database["public"]["Enums"]["experience_level"] | null
          focus_areas: string[] | null
          goal: Database["public"]["Enums"]["fitness_goal"] | null
          height: number | null
          id: string
          language: string | null
          last_completed_day_index: number | null
          lifestyle: Json | null
          name: string
          onboarding_completed: boolean | null
          premium_active: boolean | null
          premium_expires_at: string | null
          premium_started_at: string | null
          subscription: Database["public"]["Enums"]["subscription_type"] | null
          subscription_start_date: string | null
          training_days: number | null
          units: string | null
          updated_at: string
          weight: number | null
        }
        Insert: {
          age?: number | null
          avatar_url?: string | null
          created_at?: string
          email: string
          experience?: Database["public"]["Enums"]["experience_level"] | null
          focus_areas?: string[] | null
          goal?: Database["public"]["Enums"]["fitness_goal"] | null
          height?: number | null
          id: string
          language?: string | null
          last_completed_day_index?: number | null
          lifestyle?: Json | null
          name: string
          onboarding_completed?: boolean | null
          premium_active?: boolean | null
          premium_expires_at?: string | null
          premium_started_at?: string | null
          subscription?: Database["public"]["Enums"]["subscription_type"] | null
          subscription_start_date?: string | null
          training_days?: number | null
          units?: string | null
          updated_at?: string
          weight?: number | null
        }
        Update: {
          age?: number | null
          avatar_url?: string | null
          created_at?: string
          email?: string
          experience?: Database["public"]["Enums"]["experience_level"] | null
          focus_areas?: string[] | null
          goal?: Database["public"]["Enums"]["fitness_goal"] | null
          height?: number | null
          id?: string
          language?: string | null
          last_completed_day_index?: number | null
          lifestyle?: Json | null
          name?: string
          onboarding_completed?: boolean | null
          premium_active?: boolean | null
          premium_expires_at?: string | null
          premium_started_at?: string | null
          subscription?: Database["public"]["Enums"]["subscription_type"] | null
          subscription_start_date?: string | null
          training_days?: number | null
          units?: string | null
          updated_at?: string
          weight?: number | null
        }
        Relationships: []
      }
      programs: {
        Row: {
          created_at: string
          description: string | null
          id: string
          is_active: boolean | null
          name: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean | null
          name: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean | null
          name?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      routine_exercises: {
        Row: {
          created_at: string
          default_reps: string | null
          default_sets: number | null
          default_weight: number | null
          exercise_id: string
          id: string
          position: number
          routine_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          default_reps?: string | null
          default_sets?: number | null
          default_weight?: number | null
          exercise_id: string
          id?: string
          position?: number
          routine_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          default_reps?: string | null
          default_sets?: number | null
          default_weight?: number | null
          exercise_id?: string
          id?: string
          position?: number
          routine_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "routine_exercises_routine_id_fkey"
            columns: ["routine_id"]
            isOneToOne: false
            referencedRelation: "routines"
            referencedColumns: ["id"]
          },
        ]
      }
      routines: {
        Row: {
          created_at: string
          id: string
          name: string
          notes: string | null
          target_mode: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
          notes?: string | null
          target_mode?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          notes?: string | null
          target_mode?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_achievements: {
        Row: {
          achievement_id: string
          id: string
          progress: number | null
          unlocked: boolean | null
          unlocked_at: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          achievement_id: string
          id?: string
          progress?: number | null
          unlocked?: boolean | null
          unlocked_at?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          achievement_id?: string
          id?: string
          progress?: number | null
          unlocked?: boolean | null
          unlocked_at?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_achievements_achievement_id_fkey"
            columns: ["achievement_id"]
            isOneToOne: false
            referencedRelation: "achievements"
            referencedColumns: ["id"]
          },
        ]
      }
      user_stats: {
        Row: {
          current_streak: number | null
          id: string
          last_workout_date: string | null
          longest_streak: number | null
          monthly_workouts: number | null
          nutrition_streak: number | null
          pr_count: number | null
          total_reps: number | null
          total_sets: number | null
          total_volume_kg: number | null
          total_workouts: number | null
          updated_at: string
          user_id: string
          weekly_volume_kg: number | null
          weekly_workouts: number | null
        }
        Insert: {
          current_streak?: number | null
          id?: string
          last_workout_date?: string | null
          longest_streak?: number | null
          monthly_workouts?: number | null
          nutrition_streak?: number | null
          pr_count?: number | null
          total_reps?: number | null
          total_sets?: number | null
          total_volume_kg?: number | null
          total_workouts?: number | null
          updated_at?: string
          user_id: string
          weekly_volume_kg?: number | null
          weekly_workouts?: number | null
        }
        Update: {
          current_streak?: number | null
          id?: string
          last_workout_date?: string | null
          longest_streak?: number | null
          monthly_workouts?: number | null
          nutrition_streak?: number | null
          pr_count?: number | null
          total_reps?: number | null
          total_sets?: number | null
          total_volume_kg?: number | null
          total_workouts?: number | null
          updated_at?: string
          user_id?: string
          weekly_volume_kg?: number | null
          weekly_workouts?: number | null
        }
        Relationships: []
      }
      workout_exercises: {
        Row: {
          created_at: string
          exercise_id: string
          id: string
          notes: string | null
          reps: string | null
          sets: number | null
          sort_order: number | null
          weight: number | null
          workout_id: string
        }
        Insert: {
          created_at?: string
          exercise_id: string
          id?: string
          notes?: string | null
          reps?: string | null
          sets?: number | null
          sort_order?: number | null
          weight?: number | null
          workout_id: string
        }
        Update: {
          created_at?: string
          exercise_id?: string
          id?: string
          notes?: string | null
          reps?: string | null
          sets?: number | null
          sort_order?: number | null
          weight?: number | null
          workout_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workout_exercises_workout_id_fkey"
            columns: ["workout_id"]
            isOneToOne: false
            referencedRelation: "workouts"
            referencedColumns: ["id"]
          },
        ]
      }
      workout_session_exercises: {
        Row: {
          created_at: string
          exercise_id: string
          exercise_name: string
          id: string
          position: number
          session_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          exercise_id: string
          exercise_name: string
          id?: string
          position?: number
          session_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          exercise_id?: string
          exercise_name?: string
          id?: string
          position?: number
          session_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workout_session_exercises_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "workout_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      workout_session_sets: {
        Row: {
          completed: boolean | null
          created_at: string
          id: string
          notes: string | null
          reps: number
          session_exercise_id: string
          set_index: number
          user_id: string
          weight: number
        }
        Insert: {
          completed?: boolean | null
          created_at?: string
          id?: string
          notes?: string | null
          reps?: number
          session_exercise_id: string
          set_index?: number
          user_id: string
          weight?: number
        }
        Update: {
          completed?: boolean | null
          created_at?: string
          id?: string
          notes?: string | null
          reps?: number
          session_exercise_id?: string
          set_index?: number
          user_id?: string
          weight?: number
        }
        Relationships: [
          {
            foreignKeyName: "workout_session_sets_session_exercise_id_fkey"
            columns: ["session_exercise_id"]
            isOneToOne: false
            referencedRelation: "workout_session_exercises"
            referencedColumns: ["id"]
          },
        ]
      }
      workout_sessions: {
        Row: {
          created_at: string
          duration_seconds: number | null
          ended_at: string | null
          id: string
          routine_id: string | null
          routine_name: string | null
          started_at: string
          total_reps: number | null
          total_sets: number | null
          total_volume_kg: number | null
          user_id: string
        }
        Insert: {
          created_at?: string
          duration_seconds?: number | null
          ended_at?: string | null
          id?: string
          routine_id?: string | null
          routine_name?: string | null
          started_at: string
          total_reps?: number | null
          total_sets?: number | null
          total_volume_kg?: number | null
          user_id: string
        }
        Update: {
          created_at?: string
          duration_seconds?: number | null
          ended_at?: string | null
          id?: string
          routine_id?: string | null
          routine_name?: string | null
          started_at?: string
          total_reps?: number | null
          total_sets?: number | null
          total_volume_kg?: number | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workout_sessions_routine_id_fkey"
            columns: ["routine_id"]
            isOneToOne: false
            referencedRelation: "routines"
            referencedColumns: ["id"]
          },
        ]
      }
      workouts: {
        Row: {
          created_at: string
          id: string
          name: string
          program_id: string
          sort_order: number | null
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
          program_id: string
          sort_order?: number | null
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          program_id?: string
          sort_order?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "workouts_program_id_fkey"
            columns: ["program_id"]
            isOneToOne: false
            referencedRelation: "programs"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      get_program_owner: { Args: { program_id: string }; Returns: string }
      get_workout_owner: { Args: { workout_id: string }; Returns: string }
    }
    Enums: {
      experience_level: "beginner" | "intermediate" | "advanced"
      fitness_goal:
        | "lose_weight"
        | "build_muscle"
        | "maintain"
        | "improve_health"
        | "build_strength"
        | "improve_endurance"
      food_category:
        | "protein"
        | "carbs"
        | "vegetables"
        | "fruits"
        | "dairy"
        | "snacks"
        | "beverages"
        | "custom"
      meal_type: "breakfast" | "lunch" | "dinner" | "snack"
      muscle_group:
        | "chest"
        | "back"
        | "shoulders"
        | "biceps"
        | "triceps"
        | "legs"
        | "core"
        | "cardio"
        | "full_body"
      subscription_type: "free" | "premium"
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
      experience_level: ["beginner", "intermediate", "advanced"],
      fitness_goal: [
        "lose_weight",
        "build_muscle",
        "maintain",
        "improve_health",
        "build_strength",
        "improve_endurance",
      ],
      food_category: [
        "protein",
        "carbs",
        "vegetables",
        "fruits",
        "dairy",
        "snacks",
        "beverages",
        "custom",
      ],
      meal_type: ["breakfast", "lunch", "dinner", "snack"],
      muscle_group: [
        "chest",
        "back",
        "shoulders",
        "biceps",
        "triceps",
        "legs",
        "core",
        "cardio",
        "full_body",
      ],
      subscription_type: ["free", "premium"],
    },
  },
} as const
