"use client";

import { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { recommendBestCard } from "@cardpin/engine";
import { baseCurrencyFor, getFxRate, rewardLabel, rewardAmount, cleanExplanation } from "../lib/utils";
import type { CardCalc } from "../lib/utils";
import { useFxRates } from "../lib/use-fx-rates";
import { useWalletDataset } from "../lib/use-wallet-dataset";
import MainLayout from "../components/MainLayout";
import NavigationBar from "../components/NavigationBar";
import CountryAudienceSelector from "../components/CountryAudienceSelector";
import InputStrip from "../components/InputStrip";
import ResultHero from "../components/ResultHero";
import WalletManager from "../components/WalletManager";
import StatusBanner from "../components/StatusBanner";
import WelcomeBanner from "../components/WelcomeBanner";

// Dev tools exist only under `next dev`. NODE_ENV is inlined at build time, so the
// dynamic import (and the localhost fetch behind it) is dropped from production bundles.
const DevTools =
  process.env.NODE_ENV === "development"
    ? dynamic(() => import("../components/DevTools"), { ssr: false })
    : () => null;

function normalizeSpend(raw: string) {
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed <= 0) return 50;
  return parsed;
}

export default function CardPinCalculator() {
  const [country, setCountry] = useState<string>("be");
  const [audience, setAudience] = useState<"consumer" | "business">("consumer");
  const [merchantQuery, setMerchantQuery] = useState<string>("");
  const [categoryQuery, setCategoryQuery] = useState<string>("");
  const [spendInput, setSpendInput] = useState<string>("50");
  const [isForeignSpend, setIsForeignSpend] = useState<boolean>(false);
  const [spendCurrency, setSpendCurrency] = useState<string>("EUR");
  const baseCurrency = baseCurrencyFor(country);
  const [pointValue, setPointValue] = useState<number>(0.01);
  const [showWelcome, setShowWelcome] = useState<boolean | null>(null);
  const [showFullInstructions, setShowFullInstructions] = useState<boolean>(false);
  const [isScrolled, setIsScrolled] = useState(false);

  const { fxRates, fxStatus, isFxRateMissing } = useFxRates(spendCurrency, baseCurrency);
  const walletDataset = useWalletDataset(country, audience);

  const {
    dataset,
    ownedCardIds,
    setOwnedCardIds,
    loading,
    error,
    cardMonthlySpends,
    activeCardId,
    setActiveCardId,
    ownedCards,
    categoriesList,
    catalogSearch,
    setCatalogSearch,
    catalogCards,
    catalogDialogRef,
    catalogSearchRef,
    handleToggleCard,
    handleUpdateMonthlySpend,
    handleOpenCatalog,
    handleCloseCatalog,
    handleExportWallet,
    handleImportWallet,
  } = walletDataset;

  useEffect(() => {
    const saved = Number(localStorage.getItem("cardpin:point_value"));
    if (saved > 0) setPointValue(saved);
  }, []);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 50);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    const dismissed = localStorage.getItem("cardpin:welcome_dismissed");
    setShowWelcome(!dismissed);
  }, []);

  useEffect(() => {
    setSpendCurrency(baseCurrencyFor(country));
  }, [country]);

  const spendAmount = normalizeSpend(spendInput);

  function handleDismissWelcome() {
    setShowWelcome(false);
    localStorage.setItem("cardpin:welcome_dismissed", "true");
  }

  function handleSpendBlur() {
    const parsed = Number(spendInput);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setSpendInput("50");
    } else {
      setSpendInput(String(parsed));
    }
  }

  const cardResults: CardCalc[] = useMemo(() => {
    if (!dataset || !ownedCards.length) return [];

    const rate = getFxRate(fxRates, spendCurrency, baseCurrency);
    if (rate === null) return [];
    const convertedSpend = spendCurrency !== baseCurrency ? spendAmount / rate : spendAmount;
    const isForeign = spendCurrency !== baseCurrency || isForeignSpend;

    const overallRec = recommendBestCard({
      merchant: merchantQuery,
      category: categoryQuery,
      ownedCards,
      country: country.toUpperCase(),
      dataset,
      spendAmount: convertedSpend,
      isForeignSpend: isForeign,
      cardMonthlySpends,
      audience,
      includeUnownedCards: true,
      valuations: { points: pointValue, miles: pointValue },
    });

    return ownedCards
      .map((card) => {
        const rec = recommendBestCard({
          merchant: merchantQuery,
          category: categoryQuery,
          ownedCards: [card],
          country: country.toUpperCase(),
          dataset,
          spendAmount: convertedSpend,
          isForeignSpend: isForeign,
          cardMonthlySpends,
          audience,
          valuations: { points: pointValue, miles: pointValue },
        });
        const rule = rec.bestRule;
        const fxFee = isForeign ? convertedSpend * (card.fxFeePercentage ?? 0) : 0;
        let grossValue = 0;

        const bgCap = rule?.conditions?.cap;
        const minSpend = rule?.conditions?.minSpend ?? 0;
        const monthlySpend = cardMonthlySpends[card.id] ?? 0;

        if (rule) {
          if (minSpend > 0 && convertedSpend < minSpend) {
            grossValue = 0;
          } else if (bgCap !== undefined) {
            const earnedSoFar = monthlySpend * rule.rewardValue;
            const remainingReward = Math.max(0, bgCap - earnedSoFar);
            if (remainingReward === 0) {
              grossValue = 0;
            } else {
              if (rule.rewardType === "cashback_percentage") {
                grossValue = Math.min(remainingReward, convertedSpend * rule.rewardValue);
              } else if (rule.rewardType === "fixed_cashback") {
                grossValue = Math.min(remainingReward, rule.rewardValue);
              } else {
                grossValue = Math.min(remainingReward, convertedSpend * rule.rewardValue);
              }
            }
          } else {
            if (rule.rewardType === "cashback_percentage") grossValue = convertedSpend * rule.rewardValue;
            if (rule.rewardType === "fixed_cashback") grossValue = rule.rewardValue;
            if (rule.rewardType === "points" || rule.rewardType === "miles") grossValue = convertedSpend * rule.rewardValue;
          }
        }

        // Points/miles are valued in currency so they sort fairly against cashback.
        const unitValue = rule?.rewardType === "points" || rule?.rewardType === "miles" ? pointValue : 1;
        const netValue = Math.max(0, grossValue * unitValue - fxFee);

        return {
          card,
          rule,
          rec: {
            ...rec,
            unownedUnlockCard: overallRec.unownedUnlockCard,
          },
          rewardType: rec.rewardType,
          grossValue,
          fxFee,
          netValue,
          label: rewardLabel({
            card,
            rule,
            rec,
            rewardType: rec.rewardType,
            grossValue,
            fxFee,
            netValue,
            label: "",
          }),
        };
      })
      .sort((a, b) => b.netValue - a.netValue);
  }, [
    categoryQuery,
    country,
    dataset,
    isForeignSpend,
    merchantQuery,
    ownedCards,
    spendAmount,
    cardMonthlySpends,
    fxRates,
    spendCurrency,
    baseCurrency,
    audience,
    pointValue,
  ]);

  const merchantNames = useMemo(() => dataset?.merchants.map((m) => m.name).sort() ?? [], [dataset]);

  const hasSearch = merchantQuery.trim() !== "" || categoryQuery !== "";
  // Best result is top rule-matching card, or fallback to top base card if no specific rule matched
  const bestResult = cardResults.find((result) => result.rule) ?? cardResults[0] ?? null;
  const alternatives = cardResults.filter((result) => result.card.id !== bestResult?.card.id).slice(0, 4);

  const resultHeroOrStatusElement = useMemo(() => {
    if (error || ownedCards.length === 0 || !hasSearch || isFxRateMissing || !bestResult) {
      return (
        <StatusBanner
          ownedCardsLength={ownedCards.length}
          hasSearch={hasSearch}
          isFxRateMissing={isFxRateMissing}
          fxStatus={fxStatus}
          spendCurrency={spendCurrency}
          error={error}
          handleOpenCatalog={handleOpenCatalog}
        />
      );
    }

    return (
      <ResultHero
        bestResult={bestResult}
        spendAmount={spendAmount}
        spendCurrency={spendCurrency}
        isForeignSpend={spendCurrency !== baseCurrency || isForeignSpend}
        rewardAmount={rewardAmount}
        cleanExplanation={cleanExplanation}
        rewardLabel={rewardLabel}
        alternatives={alternatives}
        cardMonthlySpends={cardMonthlySpends}
      />
    );
  }, [
    error,
    ownedCards.length,
    hasSearch,
    isFxRateMissing,
    fxStatus,
    spendCurrency,
    baseCurrency,
    bestResult,
    handleOpenCatalog,
    spendAmount,
    isForeignSpend,
    alternatives,
    cardMonthlySpends,
  ]);

  return (
    <>
      {loading || showWelcome === null ? (
        <div className="loading-container">Loading card datasets...</div>
      ) : (
        <MainLayout
          navigationBar={<NavigationBar isScrolled={isScrolled} />}
          welcomeBanner={
            showWelcome === true && ownedCards.length > 0 && !hasSearch && (
              <WelcomeBanner
                showWelcome={showWelcome}
                showFullInstructions={showFullInstructions}
                setShowFullInstructions={setShowFullInstructions}
                onDismiss={handleDismissWelcome}
              />
            )
          }
          countryAudienceSelector={
            <CountryAudienceSelector
              country={country}
              setCountry={setCountry}
              audience={audience}
              setAudience={setAudience}
            />
          }
          resultHeroOrStatus={resultHeroOrStatusElement}
          inputStrip={
            ownedCards.length === 0 ? null : <InputStrip
              merchantQuery={merchantQuery}
              setMerchantQuery={setMerchantQuery}
              categoryQuery={categoryQuery}
              setCategoryQuery={setCategoryQuery}
              spendInput={spendInput}
              setSpendInput={setSpendInput}
              spendCurrency={spendCurrency}
              setSpendCurrency={setSpendCurrency}
              isForeignSpend={isForeignSpend}
              setIsForeignSpend={setIsForeignSpend}
              categoriesList={categoriesList}
              merchantNames={merchantNames}
              handleSpendBlur={handleSpendBlur}
              disabled={ownedCards.length === 0}
            />
          }
          walletManager={
            <WalletManager
              pointValue={pointValue}
              setPointValue={(v) => {
                setPointValue(v);
                localStorage.setItem("cardpin:point_value", String(v));
              }}
              country={country}
              ownedCardIds={ownedCardIds}
              ownedCards={ownedCards}
              activeCardId={activeCardId}
              setActiveCardId={setActiveCardId}
              cardMonthlySpends={cardMonthlySpends}
              handleUpdateMonthlySpend={handleUpdateMonthlySpend}
              handleToggleCard={handleToggleCard}
              handleExportWallet={handleExportWallet}
              handleImportWallet={handleImportWallet}
              setOwnedCardIds={setOwnedCardIds}
              dataset={dataset}
              catalogSearch={catalogSearch}
              setCatalogSearch={setCatalogSearch}
              catalogCards={catalogCards}
              handleOpenCatalog={handleOpenCatalog}
              handleCloseCatalog={handleCloseCatalog}
              catalogDialogRef={catalogDialogRef}
              catalogSearchRef={catalogSearchRef}
            />
          }
        />
      )}

      <DevTools />
    </>
  );
}
