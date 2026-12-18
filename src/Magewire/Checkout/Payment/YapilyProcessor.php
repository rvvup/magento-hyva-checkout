<?php

declare(strict_types=1);

namespace Rvvup\PaymentsHyvaCheckout\Magewire\Checkout\Payment;

use Magento\Checkout\Model\Session;
use Magento\Framework\Serialize\SerializerInterface;
use Magento\Quote\Model\Quote;
use Rvvup\Api\Model\PaymentType;
use Rvvup\Payments\Gateway\Method;
use Rvvup\Payments\Model\SdkProxy;
use Rvvup\Payments\ViewModel\Assets;
use Rvvup\PaymentsHyvaCheckout\Service\GetPaymentActions;
use Rvvup\PaymentsHyvaCheckout\Service\PaymentSessionManager;

/**
 * Pay by bank (GraphQL name YAPILY, REST and browser SDK name PAY_BY_BANK), driven by the Rvvup browser SDK.
 */
class YapilyProcessor extends AbstractProcessor
{
    protected $listeners = [
        'shipping_method_selected' => 'refresh',
        'coupon_code_applied' => 'refresh',
        'coupon_code_revoked' => 'refresh'
    ];

    /** @var PaymentSessionManager */
    private $paymentSessionManager;

    /** @var array */
    public $paymentSessionResult = [];

    /**
     * @param SerializerInterface $serializer
     * @param Assets $assetsModel
     * @param Session $checkoutSession
     * @param SdkProxy $sdkProxy
     * @param GetPaymentActions $getPaymentActions
     * @param PaymentSessionManager $paymentSessionManager
     */
    public function __construct(
        SerializerInterface $serializer,
        Assets $assetsModel,
        Session $checkoutSession,
        SdkProxy $sdkProxy,
        GetPaymentActions $getPaymentActions,
        PaymentSessionManager $paymentSessionManager
    ) {
        parent::__construct($serializer, $assetsModel, $getPaymentActions, $checkoutSession, $sdkProxy);

        $this->paymentSessionManager = $paymentSessionManager;
    }

    public function getMethodCode(): string
    {
        return 'rvvup_YAPILY';
    }

    /**
     * Creates the Rvvup payment session for pay by bank. Called from the SDK its beforePaymentAuth event, when
     * the shopper submits, so no session exists until they ask to pay.
     *
     * Pay by bank leaves the store page for the bank and returns through the Rvvup checkout, so the session is a
     * CHECKOUT payment. The shared module maps rvvup_YAPILY to PAY_BY_BANK for the session.
     *
     * @param string $checkoutId
     * @return void
     */
    public function createPaymentSession(string $checkoutId): void
    {
        $quote = $this->checkoutSession->getQuote();
        $this->usePayByBank($quote);

        $this->paymentSessionResult = $this->paymentSessionManager->create(
            $quote,
            $checkoutId,
            $this,
            PaymentType::CHECKOUT
        );
    }

    /**
     * The payment session and the order take the payment method from the quote. The shopper can also reach pay by
     * bank from the card form (its bank switcher), where the quote still holds the card method and the card's
     * saved card choices, which do not belong to a bank payment.
     *
     * @param Quote $quote
     * @return void
     */
    private function usePayByBank(Quote $quote): void
    {
        $payment = $quote->getPayment();
        $payment->setMethod($this->getMethodCode());
        $payment->unsAdditionalInformation(Method::SAVE_PAYMENT_METHOD);
        $payment->unsAdditionalInformation(Method::PUBLIC_HASH);
    }
}
