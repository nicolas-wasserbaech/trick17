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
      flashcard_bookmarks: {
        Row: {
          created_at: string
          flashcard_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          flashcard_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          flashcard_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "flashcard_bookmarks_flashcard_id_fkey"
            columns: ["flashcard_id"]
            isOneToOne: true
            referencedRelation: "flashcards"
            referencedColumns: ["id"]
          },
        ]
      }
      flashcard_sets: {
        Row: {
          created_at: string
          deleted_at: string | null
          id: string
          name: string
          pdf_set_id: string
        }
        Insert: {
          created_at?: string
          deleted_at?: string | null
          id?: string
          name?: string
          pdf_set_id: string
        }
        Update: {
          created_at?: string
          deleted_at?: string | null
          id?: string
          name?: string
          pdf_set_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "flashcard_sets_pdf_set_id_fkey"
            columns: ["pdf_set_id"]
            isOneToOne: false
            referencedRelation: "pdf_sets"
            referencedColumns: ["id"]
          },
        ]
      }
      flashcards: {
        Row: {
          answer: string
          flashcard_set_id: string | null
          id: string
          pdf_set_id: string
          question: string
        }
        Insert: {
          answer: string
          flashcard_set_id?: string | null
          id?: string
          pdf_set_id: string
          question: string
        }
        Update: {
          answer?: string
          flashcard_set_id?: string | null
          id?: string
          pdf_set_id?: string
          question?: string
        }
        Relationships: [
          {
            foreignKeyName: "flashcards_flashcard_set_id_fkey"
            columns: ["flashcard_set_id"]
            isOneToOne: false
            referencedRelation: "flashcard_sets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "flashcards_pdf_set_id_fkey"
            columns: ["pdf_set_id"]
            isOneToOne: false
            referencedRelation: "pdf_sets"
            referencedColumns: ["id"]
          },
        ]
      }
      folders: {
        Row: {
          color: string
          created_at: string
          deleted_at: string | null
          id: string
          name: string
          user_id: string
        }
        Insert: {
          color?: string
          created_at?: string
          deleted_at?: string | null
          id?: string
          name: string
          user_id: string
        }
        Update: {
          color?: string
          created_at?: string
          deleted_at?: string | null
          id?: string
          name?: string
          user_id?: string
        }
        Relationships: []
      }
      mc_question_sets: {
        Row: {
          created_at: string
          deleted_at: string | null
          id: string
          name: string
          pdf_set_id: string
        }
        Insert: {
          created_at?: string
          deleted_at?: string | null
          id?: string
          name?: string
          pdf_set_id: string
        }
        Update: {
          created_at?: string
          deleted_at?: string | null
          id?: string
          name?: string
          pdf_set_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "mc_question_sets_pdf_set_id_fkey"
            columns: ["pdf_set_id"]
            isOneToOne: false
            referencedRelation: "pdf_sets"
            referencedColumns: ["id"]
          },
        ]
      }
      mc_questions: {
        Row: {
          correct_indices: number[]
          id: string
          mc_question_set_id: string | null
          options: Json
          pdf_set_id: string
          question: string
        }
        Insert: {
          correct_indices?: number[]
          id?: string
          mc_question_set_id?: string | null
          options?: Json
          pdf_set_id: string
          question: string
        }
        Update: {
          correct_indices?: number[]
          id?: string
          mc_question_set_id?: string | null
          options?: Json
          pdf_set_id?: string
          question?: string
        }
        Relationships: [
          {
            foreignKeyName: "mc_questions_mc_question_set_id_fkey"
            columns: ["mc_question_set_id"]
            isOneToOne: false
            referencedRelation: "mc_question_sets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mc_questions_pdf_set_id_fkey"
            columns: ["pdf_set_id"]
            isOneToOne: false
            referencedRelation: "pdf_sets"
            referencedColumns: ["id"]
          },
        ]
      }
      pdf_sets: {
        Row: {
          created_at: string
          deleted_at: string | null
          extracted_text: string | null
          folder_id: string | null
          id: string
          name: string
          pdf_file_path: string | null
          user_id: string
        }
        Insert: {
          created_at?: string
          deleted_at?: string | null
          extracted_text?: string | null
          folder_id?: string | null
          id?: string
          name: string
          pdf_file_path?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          deleted_at?: string | null
          extracted_text?: string | null
          folder_id?: string | null
          id?: string
          name?: string
          pdf_file_path?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "pdf_sets_folder_id_fkey"
            columns: ["folder_id"]
            isOneToOne: false
            referencedRelation: "folders"
            referencedColumns: ["id"]
          },
        ]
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
