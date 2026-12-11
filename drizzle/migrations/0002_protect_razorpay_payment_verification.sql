ALTER POLICY "Admins can update all payments" ON public.payments
  USING (public.has_role(auth.uid(), 'admin'::public.app_role) AND checkout_provider IS DISTINCT FROM 'razorpay')
  WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role) AND checkout_provider IS DISTINCT FROM 'razorpay');