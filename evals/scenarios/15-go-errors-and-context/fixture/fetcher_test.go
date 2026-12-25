package fetcher

import (
	"context"
	"errors"
	"net/http"
	"net/http/httptest"
	"testing"
)

func TestFetchProfileSuccess(t *testing.T) {
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		_, _ = w.Write([]byte(`{"id":"u-1","name":"Ada"}`))
	}))
	defer srv.Close()

	got, err := FetchProfile(context.Background(), srv.Client(), srv.URL)
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if got.ID != "u-1" || got.Name != "Ada" {
		t.Fatalf("got %+v, want {ID:u-1 Name:Ada}", got)
	}
}

func TestFetchProfileNon200WrapsSentinel(t *testing.T) {
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {
		w.WriteHeader(http.StatusBadGateway)
	}))
	defer srv.Close()

	_, err := FetchProfile(context.Background(), srv.Client(), srv.URL)
	if !errors.Is(err, ErrUnexpectedStatus) {
		t.Fatalf("got err=%v, want errors.Is(err, ErrUnexpectedStatus)", err)
	}
}
