package main

import (
	"github.com/gin-gonic/gin"
	"net/http"
	"time"
	"os"
	"log"
)

var (
	loc, _ = time.LoadLocation("Asia/Kolkata")
)

func main() {
	router := gin.Default()

	router.Use(Logger())

	router.GET("/", root)
	scadaRoute(router)
	modelRoute(router)

	router.Run(":9000")
}

func root(c *gin.Context) {
	c.String(http.StatusOK, "Hello World!")
}

func Logger() gin.HandlerFunc {
    f, err := os.OpenFile("app.log", os.O_CREATE|os.O_WRONLY|os.O_APPEND, 0666)
    if err != nil {
        log.Fatalf("error opening file: %v", err)
    }

    log.SetOutput(f)

    return func(c *gin.Context) {
        start := time.Now()

        c.Next()

        end := time.Now()

        log.Printf("%s %s %s %d %s",
            // end.Format("2006-01-02 15:04:05"),
			c.ClientIP(),
            c.Request.Method,
            c.Request.URL.Path,
            c.Writer.Status(),
            end.Sub(start),
        )
    }
}
