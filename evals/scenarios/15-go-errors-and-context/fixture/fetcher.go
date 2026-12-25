package fetcher

import (
	"context"
	"errors"
	"net/http"
)

const MaxBodyBytes int64 = 1 << 20

var ErrUnexpectedStatus = errors.New("unexpected HTTP status")

type Profile struct {
	ID   string `json:"id"`
	Name string `json:"name"`
}

func FetchProfile(_ context.Context, _ *http.Client, _ string) (Profile, error) {
	return Profile{}, errors.New("not implemented")
}
