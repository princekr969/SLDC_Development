package main

import (
	"math/rand"
	"net/http"
	"sync"
	"time"

	"github.com/gin-gonic/gin"
)

var (
	dayAheadMu   sync.Mutex
	dayAheadData []map[string]interface{}
)

func modelRoute(router *gin.Engine) {
	dayAheadData = generateDayAheadData()

	go dayAheadService()

	router.GET("/model/dayahead", dayAheadHandler)
}

func dayAheadHandler(c *gin.Context) {
	c.JSON(http.StatusOK, gin.H{
		"data": getDayAheadData(),
	})
}

func getDayAheadData() []map[string]interface{} {
	dayAheadMu.Lock()
	defer dayAheadMu.Unlock()

	return dayAheadData
}

func dayAheadService() {
	for {
		now := time.Now().In(loc)

		if (now.Hour() == 6 || now.Hour() == 18) && now.Minute() == 0 {
			dayAheadMu.Lock()
			dayAheadData = generateDayAheadData()
			dayAheadMu.Unlock()
		}

		time.Sleep(time.Minute)
	}

}

func generateDayAheadData() []map[string]interface{} {
	data := []map[string]interface{}{}
	date := time.Now().In(loc)
	var hour int

	if time.Now().In(loc).Hour() > 6 && time.Now().In(loc).Hour() < 18 {
		hour = 6
	} else {
		hour = 18
	}

	date = time.Date(date.Year(), date.Month(), date.Day(), hour, 0, 0, 0, loc)

	for i := 0; i < 96; i++ {
		d := map[string]interface{}{
			"DateTime": date.Add(time.Duration(i) * time.Minute * 15).Format("2006-01-02 15:04:05"),
			"north":    1000 + rand.Float64()*1000,
			"south":    1000 + rand.Float64()*1000,
			"east":     1000 + rand.Float64()*1000,
			"west":     1000 + rand.Float64()*1000,
		}

		data = append(data, d)
	}

	return data
}
