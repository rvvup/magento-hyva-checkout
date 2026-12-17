<?php

declare(strict_types=1);

namespace Rvvup\PaymentsHyvaCheckout\Test\Unit\Magewire\Checkout\Payment;

use Magento\Checkout\Model\Session;
use Magento\Framework\Serialize\Serializer\Json;
use Magento\Quote\Model\Quote;
use Magento\Quote\Model\Quote\Payment;
use PHPUnit\Framework\TestCase;
use Rvvup\Api\Model\PaymentType;
use Rvvup\Payments\Gateway\Method;
use Rvvup\Payments\Model\SdkProxy;
use Rvvup\Payments\ViewModel\Assets;
use Rvvup\PaymentsHyvaCheckout\Magewire\Checkout\Payment\YapilyProcessor;
use Rvvup\PaymentsHyvaCheckout\Service\GetPaymentActions;
use Rvvup\PaymentsHyvaCheckout\Service\PaymentSessionManager;

class YapilyProcessorTest extends TestCase
{
    public function testIsPayByBank(): void
    {
        $processor = $this->create($this->createMock(PaymentSessionManager::class));

        $this->assertSame('rvvup_YAPILY', $processor->getMethodCode());
    }

    public function testCreatesTheSessionAsACheckoutPaymentForTheQuoteAndKeepsTheResult(): void
    {
        $quote = $this->quoteWithPayment($this->createMock(Payment::class));
        $result = ['paymentSessionId' => 'PS01', 'redirectUrl' => 'https://store.test/rvvup/redirect/in'];

        $manager = $this->createMock(PaymentSessionManager::class);
        $processor = $this->create($manager, $quote);
        $manager->expects($this->once())
            ->method('create')
            // Pay by bank returns through the Rvvup checkout, so it is not a STANDARD payment.
            ->with($quote, 'CO01', $processor, PaymentType::CHECKOUT)
            ->willReturn($result);

        $processor->createPaymentSession('CO01');

        $this->assertSame($result, $processor->paymentSessionResult);
    }

    public function testKeepsAnEmptyResultWhenTheSessionCouldNotBeCreated(): void
    {
        $manager = $this->createMock(PaymentSessionManager::class);
        // The manager reports the error to the shopper itself and returns nothing.
        $manager->method('create')->willReturn([]);
        $processor = $this->create($manager);

        $processor->createPaymentSession('CO01');

        $this->assertSame([], $processor->paymentSessionResult);
    }

    public function testPaysWithBankEvenWhenTheQuoteStillHoldsTheCardFromTheBankSwitcher(): void
    {
        $payment = $this->createMock(Payment::class);
        $payment->expects($this->once())->method('setMethod')->with('rvvup_YAPILY');
        // The card's saved card choices do not belong to a bank payment.
        $payment->expects($this->exactly(2))
            ->method('unsAdditionalInformation')
            ->withConsecutive([Method::SAVE_PAYMENT_METHOD], [Method::PUBLIC_HASH]);
        $manager = $this->createMock(PaymentSessionManager::class);
        $manager->method('create')->willReturn([]);

        $this->create($manager, $this->quoteWithPayment($payment))->createPaymentSession('CO01');
    }

    private function quoteWithPayment(Payment $payment): Quote
    {
        $quote = $this->createMock(Quote::class);
        $quote->method('getPayment')->willReturn($payment);

        return $quote;
    }

    private function create(PaymentSessionManager $manager, ?Quote $quote = null): YapilyProcessor
    {
        $session = $this->createMock(Session::class);
        $session->method('getQuote')->willReturn(
            $quote ?? $this->quoteWithPayment($this->createMock(Payment::class))
        );

        return new YapilyProcessor(
            new Json(),
            $this->createMock(Assets::class),
            $session,
            $this->createMock(SdkProxy::class),
            $this->createMock(GetPaymentActions::class),
            $manager
        );
    }
}
