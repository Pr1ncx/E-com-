import React, { createContext, useContext, useState, useEffect } from 'react';

const BagContext = createContext();

export function BagProvider({ children }) {
  const [bagItems, setBagItems] = useState([]);
  const [isBagOpen, setIsBagOpen] = useState(false);
  const [couponCode, setCouponCode] = useState('');
  const [discountPercent, setDiscountPercent] = useState(0);

  useEffect(() => {
    const savedBag = localStorage.getItem('thrift_dakaits_bag_usd');
    if (savedBag) {
      try {
        setBagItems(JSON.parse(savedBag));
      } catch (e) {
        console.error('Error loading cart data', e);
      }
    }
  }, []);

  useEffect(() => {
    localStorage.setItem('thrift_dakaits_bag_usd', JSON.stringify(bagItems));
  }, [bagItems]);

  const addToBag = (product, quantity = 1) => {
    setBagItems((prevItems) => {
      const existing = prevItems.find((item) => item.id === product.id);
      if (existing) {
        return prevItems.map((item) =>
          item.id === product.id ? { ...item, quantity: item.quantity + quantity } : item
        );
      }
      return [...prevItems, { ...product, quantity }];
    });
  };

  const removeFromBag = (productId) => {
    setBagItems((prevItems) => prevItems.filter((item) => item.id !== productId));
  };

  const increaseQuantity = (productId) => {
    setBagItems((prevItems) =>
      prevItems.map((item) =>
        item.id === productId ? { ...item, quantity: item.quantity + 1 } : item
      )
    );
  };

  const decreaseQuantity = (productId) => {
    setBagItems((prevItems) =>
      prevItems
        .map((item) =>
          item.id === productId ? { ...item, quantity: item.quantity - 1 } : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const clearBag = () => {
    setBagItems([]);
    setCouponCode('');
    setDiscountPercent(0);
  };

  const applyCoupon = (code) => {
    const upperCode = code.toUpperCase().trim();
    if (upperCode === 'ARCHIVE10') {
      setCouponCode('ARCHIVE10');
      setDiscountPercent(10);
      return { success: true, message: 'ARCHIVE10 applied — 10% archival drop discount!' };
    } else if (upperCode === 'DAKAITS20') {
      setCouponCode('DAKAITS20');
      setDiscountPercent(20);
      return { success: true, message: 'DAKAITS20 applied — 20% VIP collector discount!' };
    }
    return { success: false, message: 'Invalid promo code. Try ARCHIVE10 or DAKAITS20.' };
  };

  const removeCoupon = () => {
    setCouponCode('');
    setDiscountPercent(0);
  };

  const getSubtotal = () => {
    return bagItems.reduce((acc, item) => acc + Number(item.priceVal || 0) * item.quantity, 0);
  };

  const getDiscountAmount = () => {
    return Number(((getSubtotal() * discountPercent) / 100).toFixed(2));
  };

  const getShipping = () => {
    const subtotal = getSubtotal();
    if (subtotal === 0) return 0;
    return subtotal >= 150 ? 0 : 12; // Free shipping over $150, otherwise $12
  };

  const getTax = () => {
    return Number(((getSubtotal() - getDiscountAmount()) * 0.08).toFixed(2));
  };

  const getTotal = () => {
    return Number((getSubtotal() - getDiscountAmount() + getShipping() + getTax()).toFixed(2));
  };

  const getItemsCount = () => {
    return bagItems.reduce((acc, item) => acc + item.quantity, 0);
  };

  return (
    <BagContext.Provider
      value={{
        bagItems,
        addToBag,
        removeFromBag,
        increaseQuantity,
        decreaseQuantity,
        clearBag,
        getSubtotal,
        getDiscountAmount,
        getShipping,
        getTax,
        getTotal,
        getItemsCount,
        isBagOpen,
        setIsBagOpen,
        couponCode,
        discountPercent,
        applyCoupon,
        removeCoupon
      }}
    >
      {children}
    </BagContext.Provider>
  );
}

export function useBag() {
  return useContext(BagContext);
}
