import { afterEach, expect, test, vi } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import RazorpayReportPayment from './RazorpayReportPayment';
const mocks = vi.hoisted(()=>({request:vi.fn(),load:vi.fn()}));
vi.mock('@/lib/razorpayCheckout',()=>({paymentRequest:mocks.request,loadRazorpay:mocks.load}));
afterEach(()=>{cleanup();vi.clearAllMocks();delete (window as any).Razorpay;});
function setup(status:string) {
 mocks.request.mockResolvedValueOnce({purchaseId:'purchase-fixture',rzpOrderId:'order-fixture',keyId:'public-key-fixture',amount:49900,currency:'INR',status:'pending'}).mockResolvedValueOnce({status});
 mocks.load.mockResolvedValue(undefined);
 (window as any).Razorpay=class { constructor(private options:any){} on(){} open(){this.options.handler();} };
 const success=vi.fn();render(<RazorpayReportPayment isOpen onClose={()=>{}} onSuccess={success}/>);return success;
}
test('checkout callback does not unlock an unconfirmed purchase',async()=>{
 const success=setup('pending');fireEvent.click(screen.getByRole('button',{name:'Pay ₹499 with Razorpay'}));
 await screen.findByText(/Payment is not confirmed yet/);
 expect(success).not.toHaveBeenCalled();expect(mocks.request).toHaveBeenLastCalledWith({action:'confirm',purchaseId:'purchase-fixture'});
});
test('server verified purchase refreshes report access',async()=>{
 const success=setup('verified');fireEvent.click(screen.getByRole('button',{name:'Pay ₹499 with Razorpay'}));
 await waitFor(()=>expect(success).toHaveBeenCalledTimes(1));
});
test('provider error leaves report access locked and shows the reason',async()=>{
 mocks.request.mockRejectedValue(new Error('Razorpay account is unavailable'));const success=vi.fn();
 render(<RazorpayReportPayment isOpen onClose={()=>{}} onSuccess={success}/>);fireEvent.click(screen.getByRole('button',{name:'Pay ₹499 with Razorpay'}));
 await screen.findByText('Razorpay account is unavailable');expect(success).not.toHaveBeenCalled();
});
