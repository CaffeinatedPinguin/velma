package dev.velma.notes.internal;

import dev.velma.identity.PersonId;
import dev.velma.identity.PersonService;
import dev.velma.notes.NoteError;
import dev.velma.notes.NoteList;
import dev.velma.notes.NoteListDraft;
import dev.velma.vault.PrivateAccess;
import dev.velma.web.PageQuery;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/** The persistence steps of the note-list catalog; each call is its own transaction. */
@Slf4j
@Component
@RequiredArgsConstructor
public class NoteListStore {

    private static final int FIRST_POSITION = 1;

    private static final Set<String> SORTABLE_FIELDS = Set.of("position");

    private static final Sort DEFAULT_SORT = Sort.by(Sort.Order.asc("position"));

    private static final Sort KIND_SORT = Sort.by(Sort.Order.asc("encrypted"));

    private final NoteListRepository lists;

    private final NoteRepository notes;

    private final PersonService persons;

    private final PrivateAccess access;

    @Transactional
    public NoteList create(PersonId owner, NoteListDraft draft) {
        persons.lock(owner);
        if (draft.encrypted() && !access.granted()) {
            throw NoteError.PRIVATE_SESSION_REQUIRED.exception();
        }

        long sameKind = lists.countByPersonIdAndEncrypted(owner.value(), draft.encrypted());
        int position = (int) sameKind + FIRST_POSITION;
        NoteListEntity saved = lists.saveAndFlush(new NoteListEntity(owner, draft, position));

        return NoteListMapper.toNoteList(saved);
    }

    @Transactional
    public Optional<NoteList> rename(PersonId owner, UUID id, NoteListDraft draft) {
        persons.lock(owner);
        return lists.findByIdAndPersonId(id, owner.value())
                .filter(this::isShown)
                .map(entity -> {
                    entity.rename(draft);
                    lists.flush();

                    return NoteListMapper.toNoteList(entity);
                });
    }

    @Transactional
    public boolean delete(PersonId owner, UUID id) {
        persons.lock(owner);
        Optional<NoteListEntity> found =
                lists.findByIdAndPersonIdForUpdate(id, owner.value()).filter(this::isShown);

        if (found.isEmpty()) {
            return false;
        }

        if (notes.countByPersonIdAndListId(owner.value(), id) > 0) {
            log.debug("Rejected a note-list delete: list {} of person {} still has notes.", id, owner.value());
            throw NoteError.NOTE_LIST_NOT_EMPTY.exception();
        }

        NoteListEntity list = found.orElseThrow();
        lists.delete(list);
        lists.flush();
        List<NoteListEntity> remaining = sameKind(owner, list.isEncrypted());
        renumber(remaining);
        lists.flush();

        return true;
    }

    @Transactional
    public List<NoteList> move(PersonId owner, UUID id, int targetPosition) {
        persons.lock(owner);
        NoteListEntity found = lists.findByIdAndPersonId(id, owner.value())
                .filter(this::isShown)
                .orElseThrow(NoteError.NOTE_LIST_NOT_FOUND::exception);

        List<NoteListEntity> stored = sameKind(owner, found.isEncrypted());
        List<NoteListEntity> ordered = new ArrayList<>(stored);
        int current = indexOf(ordered, id);

        NoteListEntity moving = ordered.remove(current);
        int target = insertIndex(targetPosition, ordered.size());
        ordered.add(target, moving);
        renumber(ordered);
        lists.flush();

        return ordered.stream().map(NoteListMapper::toNoteList).toList();
    }

    @Transactional(readOnly = true)
    public Optional<NoteList> find(PersonId owner, UUID id) {
        return lists.findByIdAndPersonId(id, owner.value())
                .filter(this::isShown)
                .map(NoteListMapper::toNoteList);
    }

    @Transactional(readOnly = true)
    public Page<NoteList> page(PersonId owner, PageQuery query) {
        Pageable pageable = pageableOf(query);
        Page<NoteListEntity> page = access.granted()
                ? lists.findAllByPersonId(owner.value(), pageable)
                : lists.findAllByPersonIdAndEncryptedFalse(owner.value(), pageable);

        return page.map(NoteListMapper::toNoteList);
    }

    private boolean isShown(NoteListEntity list) {
        return !list.isEncrypted() || access.granted();
    }

    private List<NoteListEntity> sameKind(PersonId owner, boolean encrypted) {
        return lists.findAllByPersonIdAndEncryptedOrderByPositionAsc(owner.value(), encrypted);
    }

    private static int indexOf(List<NoteListEntity> ordered, UUID id) {
        for (int index = 0; index < ordered.size(); index++) {
            if (ordered.get(index).getId().equals(id)) {
                return index;
            }
        }

        return -1;
    }

    private static int insertIndex(int targetPosition, int catalogSize) {
        if (targetPosition <= FIRST_POSITION) {
            return 0;
        }

        return Math.min(targetPosition - FIRST_POSITION, catalogSize);
    }

    private static void renumber(List<NoteListEntity> ordered) {
        int position = FIRST_POSITION;
        for (NoteListEntity item : ordered) {
            item.moveTo(position);
            position++;
        }
    }

    private static Pageable pageableOf(PageQuery query) {
        Pageable pageable = query.toPageable(SORTABLE_FIELDS);
        Sort sort = pageable.getSort().isSorted() ? pageable.getSort() : DEFAULT_SORT;

        Sort grouped = KIND_SORT.and(sort);

        return PageRequest.of(pageable.getPageNumber(), pageable.getPageSize(), grouped);
    }
}
