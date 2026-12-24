SET local check_function_bodies = off;

CREATE SCHEMA "private";

CREATE TABLE "public"."app_versions" (
  "platform"    text NOT NULL,
  "min_version" text NOT NULL,
  CONSTRAINT "app_versions_min_version_check" CHECK ((min_version ~ '^\d+(\.\d+){0,2}$'::text)),
  CONSTRAINT "app_versions_pkey" PRIMARY KEY (platform),
  CONSTRAINT "app_versions_platform_check" CHECK ((platform = ANY (ARRAY['ios'::text, 'android'::text])))
);

ALTER TABLE "public"."app_versions"
  ENABLE ROW LEVEL SECURITY;

CREATE TABLE "public"."notes" (
  "id"         uuid                     NOT NULL DEFAULT gen_random_uuid(),
  "title"      text                     NOT NULL,
  "body"       text                     NOT NULL DEFAULT ''::text,
  "created_at" timestamp with time zone NOT NULL DEFAULT now(),
  "updated_at" timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "notes_body_check" CHECK ((char_length(body) <= 10000)),
  CONSTRAINT "notes_pkey" PRIMARY KEY (id),
  CONSTRAINT "notes_title_check" CHECK (((char_length(btrim(title)) >= 1) AND (char_length(btrim(title)) <= 100))),
  "user_id"    uuid                     NOT NULL DEFAULT auth.uid()
);

ALTER TABLE "public"."notes"
  ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE "public"."notes" FROM "anon";

CREATE TABLE "public"."profiles" (
  "display_name" text,
  "avatar_path"  text,
  "updated_at"   timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "profiles_avatar_path_check" CHECK ((char_length(avatar_path) <= 200)),
  CONSTRAINT "profiles_display_name_check" CHECK (((char_length(btrim(display_name)) >= 1) AND (char_length(btrim(display_name)) <= 50))),
  "id"           uuid                     NOT NULL DEFAULT auth.uid(),
  CONSTRAINT "profiles_pkey" PRIMARY KEY (id)
);

ALTER TABLE "public"."profiles"
  ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE "public"."profiles" FROM "anon";

CREATE TABLE "public"."push_tokens" (
  "token"      text                     NOT NULL,
  "user_id"    uuid                     NOT NULL,
  "updated_at" timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT "push_tokens_pkey" PRIMARY KEY (token),
  CONSTRAINT "push_tokens_token_check" CHECK ((char_length(token) <= 200))
);

ALTER TABLE "public"."push_tokens"
  ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE "public"."push_tokens" FROM "anon";

CREATE OR REPLACE FUNCTION private.register_push_token (
  push_token text
)
  RETURNS void
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
begin
  if (select auth.uid()) is null then
    raise exception 'Not signed in';
  end if;

  insert into public.push_tokens (token, user_id)
  values (push_token, (select auth.uid()))
  on conflict (token) do update set user_id = excluded.user_id, updated_at = now();
end;
$function$;

CREATE OR REPLACE FUNCTION private.set_updated_at()
  RETURNS TRIGGER
  LANGUAGE plpgsql
  SET search_path TO ''
  AS $function$
begin
  new.updated_at = now();
  return new;
end;
$function$;

CREATE OR REPLACE FUNCTION public.register_push_token (
  push_token text
)
  RETURNS void
  LANGUAGE sql
  SET search_path TO ''
  AS $function$
  select private.register_push_token(push_token);
$function$;

REVOKE ALL ON FUNCTION "public"."register_push_token"(text) FROM PUBLIC, "anon";

ALTER TABLE "public"."push_tokens"
  ADD CONSTRAINT "push_tokens_user_id_fkey" FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

CREATE INDEX push_tokens_user_id_idx ON public.push_tokens USING btree (user_id);

CREATE TRIGGER set_updated_at
  BEFORE UPDATE ON public.notes
  FOR EACH ROW
  EXECUTE FUNCTION private.set_updated_at();

CREATE TRIGGER set_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION private.set_updated_at();

CREATE POLICY "Anyone can read the minimum versions" ON "public"."app_versions"
  FOR SELECT
  TO "anon", "authenticated"
  USING (true);

CREATE POLICY "Users can delete their push tokens" ON "public"."push_tokens"
  FOR DELETE
  TO "authenticated"
  USING ((user_id = ( SELECT auth.uid() AS uid)));

CREATE POLICY "Users can read their push tokens" ON "public"."push_tokens"
  FOR SELECT
  TO "authenticated"
  USING ((user_id = ( SELECT auth.uid() AS uid)));

CREATE POLICY "Users can delete their avatar" ON "storage"."objects"
  FOR DELETE
  TO "authenticated"
  USING (((bucket_id = 'avatars'::text) AND ((storage.foldername(name))[1] = (( SELECT auth.uid() AS uid))::text)));

CREATE POLICY "Users can see their own avatar files" ON "storage"."objects"
  FOR SELECT
  TO "authenticated"
  USING (((bucket_id = 'avatars'::text) AND ((storage.foldername(name))[1] = (( SELECT auth.uid() AS uid))::text)));

CREATE POLICY "Users can upload their avatar" ON "storage"."objects"
  FOR INSERT
  TO "authenticated"
  WITH CHECK (((bucket_id = 'avatars'::text) AND ((storage.foldername(name))[1] = (( SELECT auth.uid() AS uid))::text)));

REVOKE ALL ON FUNCTION "private"."register_push_token"(text) FROM PUBLIC;

GRANT EXECUTE ON FUNCTION "private"."register_push_token"(text) TO "authenticated";

REVOKE ALL ON FUNCTION "private"."set_updated_at"() FROM PUBLIC;

GRANT EXECUTE ON FUNCTION "public"."register_push_token"(text) TO "authenticated";

REVOKE ALL ON FUNCTION "public"."register_push_token"(text) FROM "postgres";

GRANT EXECUTE ON FUNCTION "public"."register_push_token"(text) TO "postgres";

GRANT EXECUTE ON FUNCTION "public"."register_push_token"(text) TO "service_role";

GRANT USAGE ON SCHEMA "private" TO "authenticated";

REVOKE ALL ON TABLE "public"."app_versions" FROM "anon";

GRANT SELECT ON TABLE "public"."app_versions" TO "anon";

REVOKE ALL ON TABLE "public"."app_versions" FROM "authenticated";

GRANT SELECT ON TABLE "public"."app_versions" TO "authenticated";

REVOKE ALL ON TABLE "public"."app_versions" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."app_versions" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."app_versions" TO "service_role";

REVOKE ALL ON TABLE "public"."notes" FROM "authenticated";

REVOKE ALL ("body") ON TABLE "public"."notes" FROM "authenticated";

GRANT INSERT ("body"), UPDATE ("body") ON TABLE "public"."notes" TO "authenticated";

REVOKE ALL ("id") ON TABLE "public"."notes" FROM "authenticated";

GRANT INSERT ("id") ON TABLE "public"."notes" TO "authenticated";

REVOKE ALL ("title") ON TABLE "public"."notes" FROM "authenticated";

GRANT INSERT ("title"), UPDATE ("title") ON TABLE "public"."notes" TO "authenticated";

GRANT DELETE, SELECT ON TABLE "public"."notes" TO "authenticated";

REVOKE ALL ON TABLE "public"."notes" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."notes" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."notes" TO "service_role";

REVOKE ALL ON TABLE "public"."profiles" FROM "authenticated";

REVOKE ALL ("avatar_path") ON TABLE "public"."profiles" FROM "authenticated";

GRANT INSERT ("avatar_path"), UPDATE ("avatar_path") ON TABLE "public"."profiles" TO "authenticated";

REVOKE ALL ("display_name") ON TABLE "public"."profiles" FROM "authenticated";

GRANT INSERT ("display_name"), UPDATE ("display_name") ON TABLE "public"."profiles" TO "authenticated";

GRANT SELECT ON TABLE "public"."profiles" TO "authenticated";

REVOKE ALL ON TABLE "public"."profiles" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."profiles" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."profiles" TO "service_role";

REVOKE ALL ON TABLE "public"."push_tokens" FROM "authenticated";

GRANT DELETE, SELECT ON TABLE "public"."push_tokens" TO "authenticated";

REVOKE ALL ON TABLE "public"."push_tokens" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."push_tokens" TO "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."push_tokens" TO "service_role";

ALTER TABLE "public"."notes"
  ADD CONSTRAINT "notes_user_id_fkey" FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

CREATE INDEX notes_user_id_updated_at_idx ON public.notes USING btree (user_id, updated_at DESC);

CREATE POLICY "Users can create notes" ON "public"."notes"
  FOR INSERT
  TO "authenticated"
  WITH CHECK ((user_id = ( SELECT auth.uid() AS uid)));

CREATE POLICY "Users can delete their notes" ON "public"."notes"
  FOR DELETE
  TO "authenticated"
  USING ((user_id = ( SELECT auth.uid() AS uid)));

CREATE POLICY "Users can read their notes" ON "public"."notes"
  FOR SELECT
  TO "authenticated"
  USING ((user_id = ( SELECT auth.uid() AS uid)));

CREATE POLICY "Users can update their notes" ON "public"."notes"
  FOR UPDATE
  TO "authenticated"
  USING ((user_id = ( SELECT auth.uid() AS uid)))
  WITH CHECK ((user_id = ( SELECT auth.uid() AS uid)));

ALTER TABLE "public"."profiles"
  ADD CONSTRAINT "profiles_id_fkey" FOREIGN KEY (id) REFERENCES auth.users(id) ON DELETE CASCADE;

CREATE POLICY "Users can create their profile" ON "public"."profiles"
  FOR INSERT
  TO "authenticated"
  WITH CHECK ((id = ( SELECT auth.uid() AS uid)));

CREATE POLICY "Users can read their profile" ON "public"."profiles"
  FOR SELECT
  TO "authenticated"
  USING ((id = ( SELECT auth.uid() AS uid)));

CREATE POLICY "Users can update their profile" ON "public"."profiles"
  FOR UPDATE
  TO "authenticated"
  USING ((id = ( SELECT auth.uid() AS uid)))
  WITH CHECK ((id = ( SELECT auth.uid() AS uid)));

REVOKE ALL ("id") ON TABLE "public"."profiles" FROM "authenticated";

GRANT INSERT ("id"), UPDATE ("id") ON TABLE "public"."profiles" TO "authenticated";
