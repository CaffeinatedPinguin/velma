package dev.velma.web;

import java.util.List;

/** One module's contribution to the error codes of the public contract. */
record ErrorCodeSet(List<? extends ErrorCode> codes) {}
