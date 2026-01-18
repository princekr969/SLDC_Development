package main

import (
	"github.com/gin-gonic/gin"
	"math/rand"
	"net/http"
	"sync"
	"time"
)

var (
	mu   sync.Mutex
	data []map[string]interface{}
)

func scadaRoute(router *gin.Engine) {
	go generateData()

	router.GET("/scada", handler)
}

func handler(c *gin.Context) {
	c.JSON(http.StatusOK, gin.H{
		"data": getData(),
	})
}

func getData() []map[string]interface{} {
	mu.Lock()
	defer mu.Unlock()

	return data
}

func generateData() {
	for {
		mu.Lock()

		d := map[string]interface{}{
			"DateTime": time.Now().In(loc).Format("2006-01-02 15:04:05"),
			"north":    1000 + rand.Float64()*1000,
			"south":    1000 + rand.Float64()*1000,
			"east":     1000 + rand.Float64()*1000,
			"west":     1000 + rand.Float64()*1000,
		}

		if len(data) == 10 {
			data = data[1:]
			data = append(data, d)
		} else {
			data = append(data, d)
		}

		mu.Unlock()

		time.Sleep(time.Minute)
	}
}
