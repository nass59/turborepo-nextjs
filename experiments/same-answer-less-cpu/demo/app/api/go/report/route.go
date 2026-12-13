// The sales report in Go. app/api/ts/report/route.ts computes the same answer.
package route

import (
	"encoding/json"
	"net/http"
	"sort"
	"strconv"
)

const orders = 100_000

type total struct {
	Sku   string `json:"sku"`
	Units int    `json:"units"`
	Cents int    `json:"cents"`
}

func GET(w http.ResponseWriter, r *http.Request) {
	totals := map[string]*total{}
	var seed uint32 = 1

	// 100,000 made-up orders: a product, a quantity and a unit price each.
	for i := 0; i < orders; i++ {
		seed = seed*1664525 + 1013904223
		sku := "sku-" + strconv.Itoa(int(seed%50))
		units := 1 + int(seed>>8)%5
		price := 100 + int(seed>>16)%900
		t, ok := totals[sku]
		if !ok {
			t = &total{Sku: sku}
			totals[sku] = t
		}
		t.Units += units
		t.Cents += units * price
	}

	top := make([]total, 0, len(totals))
	for _, t := range totals {
		top = append(top, *t)
	}
	sort.Slice(top, func(a, b int) bool {
		if top[a].Cents != top[b].Cents {
			return top[a].Cents > top[b].Cents
		}
		return top[a].Sku < top[b].Sku
	})

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(map[string]any{"orders": orders, "top": top[:5]})
}
