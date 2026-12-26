# Builds the Linux app (bin/chanpara) and its .deb package. Needs: gcc, pkg-config, libgtk-4-dev, libwebkitgtk-6.0-dev.
PKGS = gtk4 webkitgtk-6.0
VERSION = $(shell node -p "require('../version.json').version")
BUILD = $(shell cat ../chanpara-build.txt)
DEB = build/deb

bin/chanpara: chanpara.c build/resources.c
	mkdir -p bin
	gcc -O2 -Wall -o $@ chanpara.c build/resources.c $$(pkg-config --cflags --libs $(PKGS))

build/resources.c: chanpara.gresource.xml ../chanpara-suite.html ../chanpara-build.txt
	mkdir -p build
	glib-compile-resources --sourcedir=. --target=$@ --generate-source chanpara.gresource.xml

deb: bin/chanpara
	install -d $(DEB)/DEBIAN $(DEB)/usr/bin $(DEB)/usr/share/applications
	install -m755 bin/chanpara $(DEB)/usr/bin/chanpara
	install -m644 com.chanpara.suite.desktop $(DEB)/usr/share/applications/
	for s in 48 72 96 144 192; do install -D -m644 icons/$$s.png $(DEB)/usr/share/icons/hicolor/$${s}x$${s}/apps/com.chanpara.suite.png; done
	sed -e 's/@VERSION@/$(VERSION).$(BUILD)/' -e "s/@SIZE@/$$(du -sk $(DEB)/usr | cut -f1)/" control > $(DEB)/DEBIAN/control
	dpkg-deb --root-owner-group --build $(DEB) ../Chanpara-$(VERSION)-linux-amd64.deb

.PHONY: deb
