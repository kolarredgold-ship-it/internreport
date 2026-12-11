CREATE TABLE public.report_payment_plans (code text PRIMARY KEY, amount_paise integer NOT NULL CHECK(amount_paise >= 100), currency text NOT NULL DEFAULT 'INR', generations integer NOT NULL CHECK(generations > 0));
GRANT SELECT ON public.report_payment_plans TO service_role;
ALTER TABLE public.report_payment_plans ENABLE ROW LEVEL SECURITY;
INSERT INTO public.report_payment_plans(code,amount_paise,currency,generations) VALUES ('report_topup',49900,'INR',3);
ALTER TABLE public.payments ADD COLUMN checkout_provider text, ADD COLUMN order_creation_started_at timestamptz;
CREATE UNIQUE INDEX payments_razorpay_order_unique ON public.payments(razorpay_order_id) WHERE razorpay_order_id IS NOT NULL;
CREATE INDEX payments_pending_checkout ON public.payments(user_id,created_at DESC) WHERE checkout_provider='razorpay' AND status='pending';
ALTER POLICY "Users can insert their own payments" ON public.payments WITH CHECK (auth.uid() = user_id AND status='pending' AND razorpay_order_id IS NULL AND razorpay_payment_id IS NULL AND checkout_provider IS NULL AND verified_at IS NULL AND verified_by IS NULL);
CREATE FUNCTION public.reserve_report_checkout(p_user_id uuid, p_report_id uuid DEFAULT NULL) RETURNS public.payments LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_payment public.payments; v_plan public.report_payment_plans;
BEGIN
 PERFORM pg_advisory_xact_lock(hashtextextended(p_user_id::text,0));
 IF p_report_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.reports WHERE id=p_report_id AND user_id=p_user_id) THEN RAISE EXCEPTION 'Report not found'; END IF;
 SELECT * INTO v_payment FROM public.payments WHERE user_id=p_user_id AND report_id IS NOT DISTINCT FROM p_report_id AND checkout_provider='razorpay' AND status='pending' ORDER BY created_at DESC LIMIT 1;
 IF v_payment.id IS NOT NULL THEN RETURN v_payment; END IF;
 SELECT * INTO STRICT v_plan FROM public.report_payment_plans WHERE code='report_topup';
 INSERT INTO public.payments(user_id,report_id,amount,currency,payment_type,status,checkout_provider) VALUES(p_user_id,p_report_id,v_plan.amount_paise/100,v_plan.currency,'topup','pending','razorpay') RETURNING * INTO v_payment;
 RETURN v_payment;
END; $$;
REVOKE ALL ON FUNCTION public.reserve_report_checkout(uuid,uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.reserve_report_checkout(uuid,uuid) TO service_role;