DROP POLICY IF EXISTS "Anyone can view questions" ON public.question_bank;
CREATE OR REPLACE FUNCTION public.get_practice_questions(p_category text, p_subcategory text)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = '42501';
  END IF;
  IF p_category IS NULL OR p_category NOT IN ('course', 'language', 'role') OR p_subcategory IS NULL OR length(btrim(p_subcategory)) NOT BETWEEN 1 AND 100 THEN
    RAISE EXCEPTION 'Invalid practice category or subject' USING ERRCODE = '22023';
  END IF;
  RETURN (SELECT coalesce(jsonb_agg(to_jsonb(q)), '[]'::jsonb) FROM (
    SELECT id, question, answer, difficulty
    FROM public.question_bank
    WHERE category = p_category AND subcategory = btrim(p_subcategory)
    ORDER BY id
    LIMIT 20
  ) q);
END;
$$;
REVOKE ALL ON FUNCTION public.get_practice_questions(text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_practice_questions(text, text) TO authenticated;
CREATE INDEX IF NOT EXISTS question_bank_practice_lookup_idx ON public.question_bank(category, subcategory, id);