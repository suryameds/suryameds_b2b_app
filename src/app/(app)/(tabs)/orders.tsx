import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, View } from "react-native";

import {
  AppText,
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  LoadingState,
  Pager,
  Row,
  Screen,
  SearchBar,
  Select,
  StatusBadge,
  TextField,
} from "@/components/ui";
import { useLayout } from "@/hooks/use-layout";
import { api } from "@/lib/api";
import {
  formatDate,
  formatMoney,
  ORDER_STATUSES,
  statusLabel,
} from "@/lib/format";
import type { Order, Paged } from "@/lib/types";
import Ionicons from "@expo/vector-icons/Ionicons";
import { colors, radius, space } from "@/theme";

const DATE = /^\d{4}-\d{2}-\d{2}$/;

export default function Orders() {
  const router = useRouter();
  const { isPhone } = useLayout();
  const [qInput, setQInput] = useState("");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(1);

  useEffect(() => {
    const t = setTimeout(() => {
      if (qInput !== query) {
        setQuery(qInput);
        setPage(1);
      }
    }, 350);
    return () => clearTimeout(t);
  }, [qInput, query]);

  const fromOk = !from || DATE.test(from);
  const toOk = !to || DATE.test(to);
  const q = useQuery({
    queryKey: [
      "commerce",
      "orders",
      query,
      status,
      fromOk ? from : "",
      toOk ? to : "",
      page,
    ],
    queryFn: () =>
      api<Paged<Order>>("orders", {
        query: query.trim() || undefined,
        status: status || undefined,
        from: fromOk && from ? from : undefined,
        to: toOk && to ? to : undefined,
        page,
      }),
    placeholderData: keepPreviousData,
  });
  const filtered = !!(query || status || from || to);
  const activeFilters = [status, from, to].filter(Boolean).length;
  // On phones the status/date filters fold away behind one button so the orders stay on screen.
  const [showFilters, setShowFilters] = useState(false);
  const filtersOpen = !isPhone || showFilters;

  return (
    <Screen
      title="My orders"
      onRefresh={() => q.refetch()}
      refreshing={q.isRefetching}
      busy={q.isFetching && !q.isLoading}
      headerRight={
        <Button
          small
          variant="ghost"
          title="Invoices"
          onPress={() => router.push("/invoices")}
        />
      }
    >
      <SearchBar
        value={qInput}
        onChangeText={setQInput}
        placeholder="Search order, sales order or PO number"
      />
      {isPhone && (
        <Row>
          <Button
            small
            variant={activeFilters ? "primary" : "outline"}
            title={`${showFilters ? "Hide filters" : "Filters"}${activeFilters ? ` (${activeFilters})` : ""}`}
            onPress={() => setShowFilters((x) => !x)}
          />
        </Row>
      )}
      {filtersOpen && (
        <View
          style={{ flexDirection: isPhone ? "column" : "row", gap: space.md }}
        >
          <View style={{ flex: 1 }}>
            <Select
              label="Status"
              value={status || "__all"}
              options={[
                { value: "__all", label: "All statuses" },
                ...ORDER_STATUSES.map((s) => ({
                  value: s,
                  label: statusLabel(s),
                })),
              ]}
              onChange={(v) => {
                setStatus(v === "__all" ? "" : v);
                setPage(1);
              }}
            />
          </View>
          <View style={{ flex: 1 }}>
            <TextField
              label="From (YYYY-MM-DD)"
              placeholder="2026-01-01"
              value={from}
              onChangeText={(t) => {
                setFrom(t);
                setPage(1);
              }}
              maxLength={10}
              error={fromOk ? null : "Use YYYY-MM-DD"}
            />
          </View>
          <View style={{ flex: 1 }}>
            <TextField
              label="To (YYYY-MM-DD)"
              placeholder="2026-12-31"
              value={to}
              onChangeText={(t) => {
                setTo(t);
                setPage(1);
              }}
              maxLength={10}
              error={toOk ? null : "Use YYYY-MM-DD"}
            />
          </View>
        </View>
      )}
      {filtered && (
        <Row>
          <Button
            small
            variant="ghost"
            title="Clear filters"
            onPress={() => {
              setQInput("");
              setQuery("");
              setStatus("");
              setFrom("");
              setTo("");
              setPage(1);
            }}
          />
        </Row>
      )}

      {q.isLoading ? (
        <LoadingState label="Loading orders…" />
      ) : q.isError ? (
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      ) : !q.data?.items.length ? (
        <EmptyState
          title={filtered ? "No orders match these filters" : "No orders yet"}
          text={
            filtered
              ? undefined
              : "Orders you place appear here with live status."
          }
          action={
            filtered ? undefined : (
              <Button
                title="Browse products"
                onPress={() => router.push("/products")}
              />
            )
          }
        />
      ) : (
        <View style={{ gap: space.md, opacity: q.isFetching ? 0.6 : 1 }}>
          {q.data.items.map((o) => {
            const openOrder = () => router.push({ pathname: "/order/[id]", params: { id: o.id } });
            return (
              <Pressable key={o.id} accessibilityRole="link" accessibilityLabel={`Order ${o.b2b_order_number}`} onPress={openOrder}>
                {({ pressed }) => (
                  <Card style={{ gap: space.md, opacity: pressed ? 0.9 : 1 }}>
                    <View style={{ flexDirection: "row", alignItems: "flex-start", gap: space.sm }}>
                      <View style={{ flex: 1, gap: 2 }}>
                        <AppText size="xs" tone="muted">
                          {o.b2b_order_number}
                        </AppText>
                        <AppText weight="bold" style={{ color: colors.heading }}>
                          Placed on {formatDate(o.created_at)}
                        </AppText>
                        {(o.erp_order_number || o.customer_po_number) && (
                          <AppText size="xs" tone="muted" numberOfLines={1}>
                            {[o.erp_order_number && `SO ${o.erp_order_number}`, o.customer_po_number && `PO ${o.customer_po_number}`].filter(Boolean).join(" · ")}
                          </AppText>
                        )}
                      </View>
                      <View style={{ alignItems: "flex-end", gap: space.xs }}>
                        <StatusBadge status={o.customer_status} />
                        {o.is_mock && <Badge label="MOCK" tone="warning" />}
                      </View>
                    </View>
                    <View style={{ height: 1, backgroundColor: colors.border }} />
                    <View style={{ flexDirection: "row", alignItems: "center", gap: space.sm }}>
                      <AppText size="lg" weight="bold" style={{ flex: 1, color: colors.heading }}>
                        {formatMoney(Number(o.order_total), o.currency)}
                      </AppText>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`Track order ${o.b2b_order_number}`}
                        onPress={openOrder}
                        style={{ flexDirection: "row", alignItems: "center", gap: 6, minHeight: 38, paddingHorizontal: space.md, borderRadius: radius.full, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.background }}
                      >
                        <Ionicons name="cube-outline" size={16} color={colors.heading} />
                        <AppText size="sm" weight="medium" style={{ color: colors.heading }}>
                          Track order
                        </AppText>
                      </Pressable>
                    </View>
                  </Card>
                )}
              </Pressable>
            );
          })}
          <AppText size="xs" tone="muted">
            {q.data.total} order{q.data.total === 1 ? "" : "s"}
          </AppText>
          <Pager
            page={q.data.page}
            totalPages={q.data.totalPages}
            onChange={setPage}
          />
        </View>
      )}
    </Screen>
  );
}
