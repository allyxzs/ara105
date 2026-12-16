.PHONY: build test demo grafico serve assets check clean

build:
	./bin/ara105 --version

test:
	node --test tests/*.test.ts

demo:
	./bin/ara105 demo

grafico:
	./bin/ara105 grafico > assets/grafico.svg

serve:
	./bin/ara105 serve

assets:
	python3 tools/gerar_assets.py

check: test
	./bin/ara105 grafico > /tmp/ara105-grafico-check.svg
	diff assets/grafico.svg /tmp/ara105-grafico-check.svg
	./bin/ara105 demo > /dev/null
	./bin/ara105 jornada exemplo/jornada-exemplo.json > /dev/null

clean:
	rm -rf node_modules dist
