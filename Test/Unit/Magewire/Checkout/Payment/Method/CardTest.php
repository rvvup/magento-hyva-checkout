<?php

declare(strict_types=1);

namespace Rvvup\PaymentsHyvaCheckout\Test\Unit\Magewire\Checkout\Payment\Method;

use Magento\Customer\Model\Session as CustomerSession;
use Magento\Framework\Serialize\Serializer\Json;
use PHPUnit\Framework\TestCase;
use Rvvup\Payments\Model\SdkProxy;
use Rvvup\Payments\ViewModel\Assets;
use Rvvup\PaymentsHyvaCheckout\Magewire\Checkout\Payment\Method\Card;
use Rvvup\PaymentsHyvaCheckout\Service\SavedCardsAvailability;
use Rvvup\PaymentsHyvaCheckout\Service\SavedCardTokens;

class CardTest extends TestCase
{
    private const CARDS = [['publicHash' => 'hash', 'brand' => 'MC', 'last4' => '0000', 'expiry' => '12/2033']];

    public function testInlineOffersSaveCardAndReturnsTheCards(): void
    {
        $tokens = $this->createMock(SavedCardTokens::class);
        $tokens->expects($this->once())->method('getCards')->willReturn(self::CARDS);

        $card = $this->create('INLINE', true, $tokens);

        $this->assertTrue($card->showSaveCard());
        $this->assertSame(self::CARDS, $card->getSavedCards());
        // The list is loaded once per render, not on every call.
        $this->assertSame(self::CARDS, $card->getSavedCards());
    }

    public function testModalOffersNothingAndNeverLoadsTokens(): void
    {
        $tokens = $this->createMock(SavedCardTokens::class);
        $tokens->expects($this->never())->method('getCards');

        $card = $this->create('MODAL', true, $tokens);

        $this->assertFalse($card->showSaveCard());
        $this->assertSame([], $card->getSavedCards());
    }

    public function testGuestOnInlineHasNoOptIn(): void
    {
        $tokens = $this->createMock(SavedCardTokens::class);
        $tokens->method('getCards')->willReturn([]);

        $card = $this->create('INLINE', false, $tokens);

        $this->assertFalse($card->showSaveCard());
        $this->assertSame([], $card->getSavedCards());
    }

    private function create(string $flow, bool $loggedIn, SavedCardTokens $tokens): Card
    {
        $assets = $this->createMock(Assets::class);
        $assets->method('getRvvupParametersJsObject')->willReturn(
            json_encode(['settings' => ['card' => ['flow' => $flow, 'savedCardsEnabled' => true]]])
        );

        $session = $this->createMock(CustomerSession::class);
        $session->method('isLoggedIn')->willReturn($loggedIn);

        $card = new Card(
            new Json(),
            $assets,
            $this->createMock(SdkProxy::class),
            new SavedCardsAvailability($session),
            $tokens
        );
        $card->mount();

        return $card;
    }
}
