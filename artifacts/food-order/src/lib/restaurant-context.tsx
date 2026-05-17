import React, { createContext, useContext, useEffect, useState } from "react";
import { setDefaultHeader } from "@workspace/api-client-react";

export interface RestaurantInfo {
  id: number;
  slug: string;
  name: string;
  description?: string | null;
  phone?: string | null;
  address?: string | null;
  logoUrl?: string | null;
  active: boolean;
}

interface RestaurantContextType {
  restaurant: RestaurantInfo | null;
  isLoading: boolean;
  error: string | null;
}

const RestaurantContext = createContext<RestaurantContextType>({
  restaurant: null,
  isLoading: false,
  error: null,
});

export function RestaurantProvider({ slug, children }: { slug: string; children: React.ReactNode }) {
  const [restaurant, setRestaurant] = useState<RestaurantInfo | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setIsLoading(true);
    fetch(`/api/restaurants/${slug}`)
      .then((r) => {
        if (!r.ok) throw new Error("Restaurant not found");
        return r.json();
      })
      .then((data: RestaurantInfo) => {
        setRestaurant(data);
        setDefaultHeader("x-restaurant-id", String(data.id));
        setIsLoading(false);
      })
      .catch((e) => {
        setError(e.message);
        setIsLoading(false);
      });

    return () => {
      setDefaultHeader("x-restaurant-id", null);
    };
  }, [slug]);

  return (
    <RestaurantContext.Provider value={{ restaurant, isLoading, error }}>
      {children}
    </RestaurantContext.Provider>
  );
}

export function useRestaurant() {
  return useContext(RestaurantContext);
}
