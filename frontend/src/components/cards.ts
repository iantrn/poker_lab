
/* =========================================================
   POKERLAB - CARD COMPONENT
   Version : 1.0.0
   Description : Affichage des cartes de poker
   ========================================================= */

"use strict";

export interface PokerCard { value: number; suit: string; }
export interface CardSuit { symbol: string; label: string; color: string; }
export interface CardOptions {
  hidden?: boolean; compact?: boolean; selected?: boolean; className?: string;
}
import backUrl from "../assets/pokerlab/cards/back.svg";
const cardFaces = import.meta.glob("../assets/pokerlab/cards/*.svg", { eager: true, query: "?url", import: "default" }) as Record<string, string>;
const PokerLabCards = (() => {

    /* =====================================================
       1. CONFIGURATION DES CARTES
       ===================================================== */

    const SUITS: Record<string, CardSuit> = {
        clubs: {
            symbol: "♣",
            label: "Trèfle",
            color: "black"
        },
        diamonds: {
            symbol: "♦",
            label: "Carreau",
            color: "red"
        },
        hearts: {
            symbol: "♥",
            label: "Cœur",
            color: "red"
        },
        spades: {
            symbol: "♠",
            label: "Pique",
            color: "black"
        }
    };

    const RANKS: Record<number, string> = {
        2: "2",
        3: "3",
        4: "4",
        5: "5",
        6: "6",
        7: "7",
        8: "8",
        9: "9",
        10: "10",
        11: "J",
        12: "Q",
        13: "K",
        14: "A"
    };


    /* =====================================================
       2. VALIDATION D'UNE CARTE
       ===================================================== */

    function isValidCard(card: unknown): card is PokerCard {

        if (!card || typeof card !== "object") {
            return false;
        }

        const candidate = card as Partial<PokerCard>;
        return (
            typeof candidate.value === "number" &&
            Number.isInteger(candidate.value) &&
            candidate.value >= 2 &&
            candidate.value <= 14 &&
            typeof candidate.suit === "string" &&
            Object.prototype.hasOwnProperty.call(SUITS, candidate.suit)
        );

    }


    /* =====================================================
       3. INFORMATIONS D'UNE CARTE
       ===================================================== */

    function getRank(card: unknown): string {

        if (!isValidCard(card)) {
            throw new Error("Carte invalide.");
        }

        return RANKS[card.value]!;

    }


    function getSuit(card: unknown): CardSuit {

        if (!isValidCard(card)) {
            throw new Error("Carte invalide.");
        }

        return SUITS[card.suit]!;

    }


    function getCardLabel(card: unknown): string {

        if (!isValidCard(card)) {
            return "Carte inconnue";
        }

        const rankNames: Record<number, string> = {
            11: "Valet",
            12: "Dame",
            13: "Roi",
            14: "As"
        };

        const rank =
            rankNames[card.value] ??
            String(card.value);

        return `${rank} de ${getSuit(card).label}`;

    }


    /* =====================================================
       4. CRÉATION D'UNE CARTE HTML
       ===================================================== */

    function create(card: unknown, options: CardOptions = {}): HTMLDivElement {

        const {
            hidden = false,
            compact = false,
            selected = false,
            className = ""
        } = options;

        const element = document.createElement("div");

        element.classList.add("pl-card", "nct-playing-card");

        if (compact) {
            element.classList.add("pl-card--compact");
        }

        if (selected) {
            element.classList.add("pl-card--selected");
        }

        if (className) {
            element.classList.add(...className.split(" ").filter(Boolean));
        }

        element.setAttribute("role", "img");

        if (hidden) {

            element.classList.add("pl-card--back", "pl-card--svg");
            element.style.backgroundImage = `url("${backUrl}")`;

            element.setAttribute(
                "aria-label",
                "Carte face cachée"
            );

            const pattern = document.createElement("span");
            pattern.className = "pl-card__back-symbol";
            pattern.setAttribute("aria-hidden", "true");
            const mark = document.createElement("span");
            mark.textContent = "♠";
            const edition = document.createElement("small");
            edition.textContent = "PL";
            pattern.append(mark, edition);
            element.appendChild(pattern);

            return element;

        }

        if (!isValidCard(card)) {

            element.classList.add("pl-card--empty");

            element.setAttribute(
                "aria-label",
                "Emplacement de carte vide"
            );

            return element;

        }

        const suit = getSuit(card);
        const rank = getRank(card);

        element.classList.add(
            suit.color === "red"
                ? "pl-card--red"
                : "pl-card--black"
        );

        element.setAttribute(
            "aria-label",
            getCardLabel(card)
        );

        const faceUrl = cardFaces[`../assets/pokerlab/cards/${rank}${card.suit.charAt(0)}.svg`];
        if (!faceUrl) throw new Error("Asset SVG manquant : " + rank + card.suit);
        element.classList.add("pl-card--svg");
        element.style.backgroundImage = `url("${faceUrl}")`;

        // Card face: prominent rank and suit, with a mirrored
        // corner for recognition at both table and review sizes.
        const corner = document.createElement("div");
        corner.className = "pl-card__corner pl-card__corner--top";
        const rankMark = document.createElement("span");
        rankMark.className = "pl-card__rank";
        rankMark.textContent = rank;
        const suitMark = document.createElement("span");
        suitMark.className = "pl-card__suit";
        suitMark.textContent = suit.symbol;
        corner.append(rankMark, suitMark);
        const centerpiece = document.createElement("span");
        centerpiece.className = "pl-card__center";
        centerpiece.textContent = suit.symbol;
        centerpiece.setAttribute("aria-hidden", "true");
        const mirror = corner.cloneNode(true) as HTMLDivElement;
        mirror.className = "pl-card__corner pl-card__corner--bottom";
        mirror.setAttribute("aria-hidden", "true");
        element.append(corner, centerpiece, mirror);

        return element;

    }


    /* =====================================================
       5. CRÉATION D'UNE SÉRIE DE CARTES
       ===================================================== */

    function createMany(cards: unknown, options: CardOptions = {}): HTMLDivElement {

        if (!Array.isArray(cards)) {
            throw new Error("La liste des cartes doit être un tableau.");
        }

        const container = document.createElement("div");

        container.className = "pl-cards";

        if (options.className) {
            container.classList.add(
                ...options.className.split(" ").filter(Boolean)
            );
        }

        cards.forEach((card) => {

            container.appendChild(
                create(card, options)
            );

        });

        return container;

    }


    /* =====================================================
       6. AFFICHAGE DANS UN CONTENEUR EXISTANT
       ===================================================== */

    function renderInto(container: Element | string | null, cards: unknown, options: CardOptions = {}): Element {

        if (typeof container === "string") {
            container = document.querySelector(container);
        }

        if (!container) {
            throw new Error("Conteneur de cartes introuvable.");
        }

        if (!Array.isArray(cards)) {
            throw new Error("La liste des cartes est invalide.");
        }

        container.replaceChildren();

        const cardGroup = createMany(cards, options);

        container.appendChild(cardGroup);

        return container;

    }


    /* =====================================================
       7. AFFICHAGE DES CARTES PRIVATIVES
       ===================================================== */

    function renderHoleCards(container: Element | string | null, cards: unknown, options: CardOptions = {}): Element {

        if (!Array.isArray(cards)) {
            throw new Error("Les cartes privatives sont invalides.");
        }

        if (cards.length !== 2) {
            throw new Error(
                "Un joueur doit posséder exactement deux cartes."
            );
        }

        return renderInto(
            container,
            cards,
            {
                ...options,
                className: [
                    "pl-hole-cards",
                    options.className ?? ""
                ].join(" ")
            }
        );

    }


    /* =====================================================
       8. AFFICHAGE DU BOARD
       ===================================================== */

    function renderBoard(container: Element | string | null, cards: unknown, options: CardOptions = {}): Element {

        if (!Array.isArray(cards)) {
            throw new Error("Le board est invalide.");
        }

        if (cards.length > 5) {
            throw new Error(
                "Le board ne peut pas contenir plus de cinq cartes."
            );
        }

        const visibleCards: unknown[] = [...cards];

        while (visibleCards.length < 5) {
            visibleCards.push(null);
        }

        if (typeof container === "string") {
            container = document.querySelector(container);
        }

        if (!container) {
            throw new Error("Conteneur du board introuvable.");
        }

        container.replaceChildren();

        const group = document.createElement("div");

        group.className = "pl-board";

        if (options.className) {
            group.classList.add(
                ...options.className.split(" ").filter(Boolean)
            );
        }

        visibleCards.forEach((card) => {

            group.appendChild(
                card
                    ? create(card, options)
                    : create(null, {
                        ...options,
                        className: "pl-card--board-slot"
                    })
            );

        });

        container.appendChild(group);

        return container;

    }


    /* =====================================================
       9. API PUBLIQUE
       ===================================================== */

    return {

        SUITS,
        RANKS,

        isValidCard,

        getRank,
        getSuit,
        getCardLabel,

        create,
        createMany,

        renderInto,
        renderHoleCards,
        renderBoard

    };

})();


/* =========================================================
   10. EXPORT DU MODULE
   ========================================================= */

export type PokerLabCardsApi = typeof PokerLabCards;
export function installCards(): PokerLabCardsApi {
  (window as Window & { PokerLabCards?: PokerLabCardsApi }).PokerLabCards = PokerLabCards;
  return PokerLabCards;
}
